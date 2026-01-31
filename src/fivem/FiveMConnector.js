import axios from 'axios';
import { EmbedBuilder } from 'discord.js';
import cron from 'node-cron';

class FiveMConnector {
  constructor(client) {
    this.client = client;
    this.baseURL = process.env.FIVEM_SERVER_URL;
    this.txAdminURL = process.env.TXADMIN_URL;
    this.txAdminKey = process.env.TXADMIN_API_KEY;
    
    this.lastStatus = null;
    this.lastPlayerCount = 0;

    // Vérifier le statut toutes les 30 secondes
    this.startStatusChecker();
  }

  startStatusChecker() {
    cron.schedule('*/30 * * * * *', async () => {
      await this.checkServerStatus();
    });

    console.log('✓ Vérification status FiveM démarrée (30s)');
  }

  async checkServerStatus() {
    try {
      const status = await this.getServerStatus();
      
      // Détection crash
      if (this.lastStatus === true && status.online === false) {
        await this.sendCrashAlert();
      }

      // Détection redémarrage
      if (this.lastStatus === false && status.online === true) {
        await this.sendRestartNotification();
      }

      // Mise à jour status
      await this.updateStatusChannel(status);

      // Sauvegarder stats
      await this.saveServerStats(status);

      this.lastStatus = status.online;
      this.lastPlayerCount = status.players;

    } catch (error) {
      console.error('Erreur vérification status:', error.message);
    }
  }

  async getServerStatus() {
  try {
    const info = await axios.get(`${this.baseURL}/info.json`, { timeout: 5000 });
    const players = await axios.get(`${this.baseURL}/players.json`, { timeout: 5000 });

    return {
      online: true,
      players: players.data.length,
      maxPlayers: Number(info.data.vars?.sv_maxClients) || 48,
      serverName: info.data.vars?.sv_projectName || process.env.FIVEM_SERVER_NAME,
      gametype: 'RP',
      mapname: 'Los Santos'
    };
  } catch (err) {
    return {
      online: false,
      players: 0,
      maxPlayers: 0,
      serverName: process.env.FIVEM_SERVER_NAME
    };
  }
}
  async getPlayers() {
    try {
      const response = await axios.get(`${this.baseURL}/players.json`, {
        timeout: 5000
      });

      return response.data.map(player => ({
        id: player.id,
        name: player.name,
        identifiers: player.identifiers,
        ping: player.ping,
      }));
    } catch (error) {
      console.error('Erreur récupération joueurs:', error.message);
      return [];
    }
  }

  async getPlayerByLicense(license) {
    const players = await this.getPlayers();
    return players.find(p => 
      p.identifiers.some(id => id.includes(license))
    );
  }

  async kickPlayer(playerId, reason) {
    try {
      // Utiliser txAdmin API si disponible
      if (this.txAdminURL && this.txAdminKey) {
        await axios.post(`${this.txAdminURL}/player/kick`, {
          id: playerId,
          reason: reason
        }, {
          headers: { 'X-TxAdmin-Token': this.txAdminKey }
        });
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Erreur kick joueur:', error.message);
      return false;
    }
  }

  async banPlayer(license, reason, duration) {
    try {
      if (this.txAdminURL && this.txAdminKey) {
        await axios.post(`${this.txAdminURL}/player/ban`, {
          license: license,
          reason: reason,
          duration: duration
        }, {
          headers: { 'X-TxAdmin-Token': this.txAdminKey }
        });
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Erreur ban joueur:', error.message);
      return false;
    }
  }

  async sendCrashAlert() {
    try {
      const channel = await this.client.channels.fetch(process.env.CHANNEL_STATUS);
      
      const embed = new EmbedBuilder()
        .setColor('#FF0000')
        .setTitle('🔴 SERVEUR CRASH !')
        .setDescription('Le serveur FiveM vient de crash')
        .setTimestamp()
        .addFields(
          { name: '⏰ Heure du crash', value: new Date().toLocaleString('fr-FR'), inline: true },
          { name: '👥 Joueurs connectés', value: this.lastPlayerCount.toString(), inline: true }
        );

      await channel.send({ content: '@everyone', embeds: [embed] });

      // Log dans la DB
      await this.client.db.addLog('server', {
        action: 'crash',
        details: `Serveur crash avec ${this.lastPlayerCount} joueurs`
      });

      // Webhook
      if (process.env.WEBHOOK_LOGS_SERVER) {
        await this.sendWebhook(process.env.WEBHOOK_LOGS_SERVER, embed);
      }
    } catch (error) {
      console.error('Erreur envoi alerte crash:', error);
    }
  }

  async sendRestartNotification() {
    try {
      const channel = await this.client.channels.fetch(process.env.CHANNEL_STATUS);
      
      const embed = new EmbedBuilder()
        .setColor('#00FF00')
        .setTitle('🟢 SERVEUR EN LIGNE')
        .setDescription('Le serveur FiveM est de retour en ligne')
        .setTimestamp();

      await channel.send({ embeds: [embed] });

      // Log dans la DB
      await this.client.db.addLog('server', {
        action: 'restart',
        details: 'Serveur redémarré'
      });
    } catch (error) {
      console.error('Erreur envoi notification restart:', error);
    }
  }

  async updateStatusChannel(status) {
    try {
      const channel = await this.client.channels.fetch(process.env.CHANNEL_STATUS);
      
      // Récupérer le dernier message
      const messages = await channel.messages.fetch({ limit: 1 });
      const lastMessage = messages.first();

      const embed = new EmbedBuilder()
        .setColor(status.online ? '#00FF00' : '#FF0000')
        .setTitle(`📊 Status du Serveur`)
        .setDescription(status.serverName)
        .addFields(
          { 
            name: '🟢 Statut', 
            value: status.online ? 'En ligne' : 'Hors ligne', 
            inline: true 
          },
          { 
            name: '👥 Joueurs', 
            value: `${status.players}/${status.maxPlayers}`, 
            inline: true 
          },
          { 
            name: '🎮 Mode', 
            value: status.gametype || 'RP', 
            inline: true 
          }
        )
        .setFooter({ text: 'Mise à jour automatique toutes les 30s' })
        .setTimestamp();

      if (lastMessage && lastMessage.author.id === this.client.user.id) {
        await lastMessage.edit({ embeds: [embed] });
      } else {
        await channel.send({ embeds: [embed] });
      }
    } catch (error) {
      console.error('Erreur mise à jour status:', error);
    }
  }

  async saveServerStats(status) {
  if (!process.env.USE_DATABASE || process.env.USE_DATABASE === 'false') return;

  try {
    await this.client.db.query(
      `INSERT INTO server_stats (online_players, max_players, is_online, recorded_at)
       VALUES (?, ?, ?, NOW())`,
      [status.players, status.maxPlayers, status.online]
    );
  } catch (e) {
    console.error('Erreur sauvegarde stats:', e.message);
  }
}


  async sendWebhook(webhookURL, embed) {
    try {
      await axios.post(webhookURL, {
        embeds: [embed.toJSON()]
      });
    } catch (error) {
      console.error('Erreur envoi webhook:', error);
    }
  }

  async executeCommand(command) {
    try {
      if (this.txAdminURL && this.txAdminKey) {
        await axios.post(`${this.txAdminURL}/console`, {
          command: command
        }, {
          headers: { 'X-TxAdmin-Token': this.txAdminKey }
        });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Erreur exécution commande:', error);
      return false;
    }
  }

  async restartServer() {
    return await this.executeCommand('restart 60');
  }

  async stopServer() {
    return await this.executeCommand('stop');
  }
}

export default FiveMConnector;
