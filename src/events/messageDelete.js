import { Events, EmbedBuilder } from 'discord.js';
import axios from 'axios';

export default {
  name: Events.MessageDelete,
  async execute(message, client) {
    if (!message.guild) return;
    if (message.author?.bot) return;

    try {
      // Sauvegarder dans la DB
      await client.db.query(
        `INSERT INTO deleted_messages (message_id, channel_id, user_id, content, attachments) 
         VALUES (?, ?, ?, ?, ?)`,
        [
          message.id,
          message.channel.id,
          message.author?.id || null,
          message.content || null,
          JSON.stringify(message.attachments.map(a => ({ url: a.url, name: a.name })))
        ]
      );

      // Logger la suppression
      await logDeletedMessage(message, client);

    } catch (error) {
      console.error('Erreur messageDelete:', error);
    }
  },
};

async function logDeletedMessage(message, client) {
  try {
    const logsChannel = await client.channels.fetch(process.env.CHANNEL_LOGS);
    if (!logsChannel) return;

    const embed = new EmbedBuilder()
      .setColor('#FF6B6B')
      .setAuthor({ 
        name: message.author?.tag || 'Utilisateur inconnu', 
        iconURL: message.author?.displayAvatarURL({ dynamic: true }) 
      })
      .setTitle('🗑️ Message Supprimé')
      .addFields(
        { name: '📝 Salon', value: `${message.channel}`, inline: true },
        { name: '👤 Auteur', value: message.author ? `${message.author}` : 'Inconnu', inline: true },
        { name: '⏰ Date', value: `<t:${Math.floor(message.createdTimestamp / 1000)}:R>`, inline: true }
      )
      .setTimestamp();

    if (message.content && message.content.length > 0) {
      embed.addFields({ 
        name: '💬 Contenu', 
        value: message.content.length > 1024 
          ? message.content.substring(0, 1021) + '...' 
          : message.content 
      });
    }

    if (message.attachments.size > 0) {
      const attachmentList = message.attachments.map(a => `[${a.name}](${a.url})`).join('\n');
      embed.addFields({ name: '📎 Pièces jointes', value: attachmentList });
    }

    await logsChannel.send({ embeds: [embed] });

    // Webhook
    if (process.env.WEBHOOK_LOGS_MODERATION) {
      await axios.post(process.env.WEBHOOK_LOGS_MODERATION, {
        embeds: [embed.toJSON()]
      });
    }

  } catch (error) {
    console.error('Erreur log message supprimé:', error);
  }
}
