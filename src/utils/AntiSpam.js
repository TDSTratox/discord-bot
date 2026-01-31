import { EmbedBuilder, PermissionsBitField } from 'discord.js';
import axios from 'axios';

class AntiSpam {
  constructor(client) {
    this.client = client;

    this.messageCache = new Map(); // userId => [{ timestamp, content, channelId }]
    this.warnedUsers = new Map();  // userId => timestamp

    // Config
    this.maxMessages = Number(process.env.ANTI_SPAM_MESSAGES) || 5;
    this.timeWindow = Number(process.env.ANTI_SPAM_TIME) || 10; // secondes
    this.muteDuration = 300; // secondes (5 min)

    this.startCleanup();
  }

  /* =======================
     CHECK MESSAGE
  ======================= */
  async checkMessage(message) {
    try {
      if (!message.guild) return false;
      if (message.author.bot) return false;

      // bypass staff
      if (
        message.member.permissions.has(PermissionsBitField.Flags.Administrator) ||
        message.member.permissions.has(PermissionsBitField.Flags.ManageMessages)
      ) {
        return false;
      }

      // ignorer messages trop courts / emojis only
      if (!message.content || message.content.length < 5) return false;

      const userId = message.author.id;
      const now = Date.now();

      if (!this.messageCache.has(userId)) {
        this.messageCache.set(userId, []);
      }

      const cache = this.messageCache.get(userId);

      cache.push({
        content: message.content,
        timestamp: now,
        channelId: message.channel.id,
      });

      // garder seulement les messages récents
      const recentMessages = cache.filter(
        m => now - m.timestamp <= this.timeWindow * 1000
      );
      this.messageCache.set(userId, recentMessages);

      /* === SPAM PAR VOLUME === */
      if (recentMessages.length >= this.maxMessages) {
        return await this.handleSpam(message, recentMessages, 'Messages trop rapides');
      }

      /* === SPAM IDENTIQUE === */
      const identical = recentMessages.filter(
        m => m.content === message.content
      );

      if (identical.length >= 3) {
        return await this.handleSpam(message, recentMessages, 'Messages identiques répétés');
      }

      /* === SPAM MENTIONS === */
      if (message.mentions.users.size >= 5) {
        return await this.handleSpam(message, recentMessages, 'Mentions excessives');
      }

      return false;
    } catch (err) {
      console.error('AntiSpam check error:', err);
      return false;
    }
  }

  /* =======================
     HANDLE SPAM
  ======================= */
  async handleSpam(message, messages, reason) {
    const userId = message.author.id;
    const now = Date.now();

    // déjà averti récemment → mute
    if (this.warnedUsers.has(userId)) {
      await this.muteUser(message);
      return true;
    }

    this.warnedUsers.set(userId, now);

    await this.deleteSpamMessages(message, messages);

    const warnEmbed = new EmbedBuilder()
      .setColor('#FFA500')
      .setTitle('⚠️ Anti-Spam')
      .setDescription(`${message.author}, ralentissez votre envoi de messages.`)
      .addFields(
        { name: 'Raison', value: reason },
        { name: 'Action suivante', value: 'Mute automatique' }
      )
      .setTimestamp();

    const warnMsg = await message.channel.send({ embeds: [warnEmbed] });

    setTimeout(() => {
      warnMsg.delete().catch(() => {});
      this.warnedUsers.delete(userId);
    }, 30_000);

    await this.client.db?.addLog?.('moderation', {
      user_id: userId,
      action: 'anti_spam_warn',
      details: reason,
    });

    return true;
  }

  /* =======================
     MUTE USER
  ======================= */
  async muteUser(message) {
    const guild = message.guild;
    const member = message.member;

    let muteRole = guild.roles.cache.find(r => r.name === 'Muted');

    if (!muteRole) {
      muteRole = await guild.roles.create({
        name: 'Muted',
        color: '#808080',
        permissions: [],
      });

      // bloquer partout
      for (const channel of guild.channels.cache.values()) {
        await channel.permissionOverwrites.create(muteRole, {
          SendMessages: false,
          SendMessagesInThreads: false,
          AddReactions: false,
          Speak: false,
          CreatePublicThreads: false,
          CreatePrivateThreads: false,
        }).catch(() => {});
      }
    }

    await member.roles.add(muteRole);

    const muteEmbed = new EmbedBuilder()
      .setColor('#FF0000')
      .setTitle('🔇 Mute automatique')
      .setDescription(`${message.author} a été mute pour spam`)
      .addFields(
        { name: 'Durée', value: `${this.muteDuration / 60} minutes`, inline: true },
        { name: 'Raison', value: 'Spam persistant', inline: true }
      )
      .setTimestamp();

    await message.channel.send({ embeds: [muteEmbed] });

    const expiresAt = new Date(Date.now() + this.muteDuration * 1000);

    await this.client.db?.addSanction?.({
      user_id: message.author.id,
      moderator_id: this.client.user.id,
      type: 'mute',
      reason: 'Anti-spam automatique',
      duration: this.muteDuration,
      expires_at: expiresAt,
    });

    setTimeout(async () => {
      try {
        await member.roles.remove(muteRole);
        await message.channel.send({
          embeds: [
            new EmbedBuilder()
              .setColor('#00FF00')
              .setTitle('🔊 Unmute automatique')
              .setDescription(`${message.author} peut de nouveau parler`)
              .setTimestamp(),
          ],
        });
      } catch {}
    }, this.muteDuration * 1000);

    this.messageCache.delete(message.author.id);
    this.warnedUsers.delete(message.author.id);
  }

  /* =======================
     DELETE SPAM MESSAGES
  ======================= */
  async deleteSpamMessages(message, messages) {
    try {
      const channel = message.channel;
      const fetched = await channel.messages.fetch({ limit: 100 });

      const toDelete = fetched.filter(m =>
        m.author.id === message.author.id &&
        messages.some(msg => msg.content === m.content)
      );

      if (toDelete.size > 0) {
        await channel.bulkDelete(toDelete, true).catch(() => {});
      }
    } catch (err) {
      console.error('AntiSpam delete error:', err);
    }
  }

  /* =======================
     CLEANUP CACHE
  ======================= */
  startCleanup() {
    setInterval(() => {
      const now = Date.now();
      const maxAge = this.timeWindow * 2000;

      for (const [userId, msgs] of this.messageCache.entries()) {
        const recent = msgs.filter(m => now - m.timestamp < maxAge);
        if (recent.length === 0) {
          this.messageCache.delete(userId);
        } else {
          this.messageCache.set(userId, recent);
        }
      }
    }, 60_000);
  }
}

export default AntiSpam;
