import { EmbedBuilder } from 'discord.js';

class XPSystem {
  constructor(client, db) {
    this.client = client;
    this.db = db;
    this.enabled = process.env.XP_ENABLED === 'true';
    this.xpPerMessage = parseInt(process.env.XP_PER_MESSAGE) || 10;
    this.cooldown = parseInt(process.env.XP_COOLDOWN) || 60;
    this.cooldowns = new Map();
  }

  calculateLevel(xp) {
    // Formule: niveau = racine carrée de (XP / 100)
    return Math.floor(Math.sqrt(xp / 100));
  }

  calculateXPForLevel(level) {
    // XP requis pour atteindre un niveau
    return Math.pow(level, 2) * 100;
  }

  async addXP(userId, channelId) {
    if (!this.enabled) return;

    // Vérifier cooldown
    const now = Date.now();
    const cooldownKey = `${userId}-${channelId}`;
    const lastGain = this.cooldowns.get(cooldownKey);

    if (lastGain && (now - lastGain) < this.cooldown * 1000) {
      return; // Encore en cooldown
    }

    try {
      // Récupérer les données actuelles
      const userData = await this.db.getUserXP(userId);
      const currentXP = userData ? userData.xp : 0;
      const currentLevel = userData ? userData.level : 0;

      // Ajouter XP (avec bonus aléatoire de 0-5)
      const xpGain = this.xpPerMessage + Math.floor(Math.random() * 6);
      const newXP = currentXP + xpGain;
      const newLevel = this.calculateLevel(newXP);

      // Enregistrer dans la DB
      await this.db.addXP(userId, xpGain);

      // Vérifier level up
      if (newLevel > currentLevel) {
        await this.handleLevelUp(userId, newLevel, channelId);
      }

      // Mettre à jour le cooldown
      this.cooldowns.set(cooldownKey, now);

      // Nettoyer les vieux cooldowns toutes les 5 minutes
      if (this.cooldowns.size > 1000) {
        this.cleanCooldowns();
      }

    } catch (error) {
      console.error('Erreur ajout XP:', error);
    }
  }

  async handleLevelUp(userId, newLevel, channelId) {
    try {
      // Mettre à jour le niveau dans la DB
      await this.db.updateLevel(userId, newLevel);

      // Récupérer l'utilisateur
      const user = await this.client.users.fetch(userId);
      const channel = await this.client.channels.fetch(channelId);

      // Créer l'embed de level up
      const embed = new EmbedBuilder()
        .setColor('#FFD700')
        .setTitle('🎉 LEVEL UP !')
        .setDescription(`Félicitations ${user}!`)
        .addFields(
          { name: '⬆️ Nouveau niveau', value: `**${newLevel}**`, inline: true },
          { name: '🎯 XP requis pour le prochain', value: this.calculateXPForLevel(newLevel + 1).toLocaleString(), inline: true }
        )
        .setThumbnail(user.displayAvatarURL({ dynamic: true }))
        .setTimestamp();

      // Envoyer le message
      await channel.send({ embeds: [embed] });

      // Donner des récompenses selon le niveau
      await this.giveRewards(userId, newLevel);

    } catch (error) {
      console.error('Erreur level up:', error);
    }
  }

  async giveRewards(userId, level) {
    try {
      const guild = this.client.guilds.cache.get(process.env.GUILD_ID);
      const member = await guild.members.fetch(userId);

      // Récompenses par pallier
      const rewards = {
        5: { role: null, message: 'Membre actif !' },
        10: { role: null, message: 'Membre dévoué !' },
        20: { role: null, message: 'Membre vétéran !' },
        30: { role: null, message: 'Légende de la communauté !' },
        50: { role: null, message: 'Icône du serveur !' }
      };

      if (rewards[level]) {
        // Ajouter un rôle si configuré
        if (rewards[level].role) {
          const role = guild.roles.cache.get(rewards[level].role);
          if (role) {
            await member.roles.add(role);
          }
        }

        // Envoyer un DM avec la récompense
        try {
          const dmEmbed = new EmbedBuilder()
            .setColor('#FFD700')
            .setTitle('🎁 Récompense de niveau !')
            .setDescription(`Vous avez atteint le niveau ${level} !\n\n${rewards[level].message}`)
            .setTimestamp();

          await member.send({ embeds: [dmEmbed] });
        } catch (error) {
          // L'utilisateur a peut-être les DMs fermés
          console.log(`Impossible d'envoyer un DM à ${userId}`);
        }
      }
    } catch (error) {
      console.error('Erreur attribution récompenses:', error);
    }
  }

  async getLeaderboard(limit = 10) {
    try {
      const topUsers = await this.db.getTopXP(limit);
      
      const leaderboard = await Promise.all(
        topUsers.map(async (userData, index) => {
          try {
            const user = await this.client.users.fetch(userData.user_id);
            return {
              position: index + 1,
              username: user.username,
              level: userData.level,
              xp: userData.xp,
              messages: userData.total_messages
            };
          } catch (error) {
            return null;
          }
        })
      );

      return leaderboard.filter(user => user !== null);
    } catch (error) {
      console.error('Erreur leaderboard:', error);
      return [];
    }
  }

  async getUserRank(userId) {
    try {
      const userData = await this.db.getUserXP(userId);
      if (!userData) return null;

      // Récupérer tous les utilisateurs avec plus d'XP
      const [rows] = await this.db.pool.execute(
        'SELECT COUNT(*) as rank FROM xp_system WHERE xp > ?',
        [userData.xp]
      );

      return {
        rank: rows[0].rank + 1,
        level: userData.level,
        xp: userData.xp,
        xpForNext: this.calculateXPForLevel(userData.level + 1),
        messages: userData.total_messages
      };
    } catch (error) {
      console.error('Erreur getUserRank:', error);
      return null;
    }
  }

  cleanCooldowns() {
    const now = Date.now();
    const maxAge = this.cooldown * 1000 * 2; // 2x le cooldown

    for (const [key, timestamp] of this.cooldowns.entries()) {
      if (now - timestamp > maxAge) {
        this.cooldowns.delete(key);
      }
    }
  }

  createProgressBar(current, max, length = 10) {
    const percentage = current / max;
    const filled = Math.round(length * percentage);
    const empty = length - filled;
    
    return '█'.repeat(filled) + '░'.repeat(empty);
  }

  async createRankCard(userId) {
    // Cette fonction pourrait être étendue pour créer une image avec Canvas
    const rank = await this.getUserRank(userId);
    if (!rank) return null;

    const user = await this.client.users.fetch(userId);
    const progress = rank.xp - this.calculateXPForLevel(rank.level);
    const needed = rank.xpForNext - this.calculateXPForLevel(rank.level);
    const progressBar = this.createProgressBar(progress, needed, 20);

    const embed = new EmbedBuilder()
      .setColor('#5865F2')
      .setAuthor({ name: user.username, iconURL: user.displayAvatarURL({ dynamic: true }) })
      .setTitle(`📊 Profil de ${user.username}`)
      .addFields(
        { name: '🏆 Rang', value: `#${rank.rank}`, inline: true },
        { name: '⭐ Niveau', value: rank.level.toString(), inline: true },
        { name: '💬 Messages', value: rank.messages.toLocaleString(), inline: true },
        { 
          name: '📈 Progression', 
          value: `${progressBar}\n${progress.toLocaleString()} / ${needed.toLocaleString()} XP`, 
          inline: false 
        }
      )
      .setTimestamp();

    return embed;
  }
}

export default XPSystem;
