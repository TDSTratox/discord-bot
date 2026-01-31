import { Events, ActivityType } from 'discord.js';
import chalk from 'chalk';

export default {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    console.log(chalk.green(`\n✓ Bot connecté en tant que ${client.user.tag}`));
    console.log(chalk.cyan(`📊 ${client.guilds.cache.size} serveur(s)`));
    console.log(chalk.cyan(`👥 ${client.users.cache.size} utilisateur(s)`));
    console.log(chalk.cyan('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'));

    // Démarrer le système anti-spam
    client.antiSpam.startCleanup();

    // Récupérer le status du serveur FiveM
    const status = await client.fivem.getServerStatus();
    
    // Définir la présence
    updatePresence(client, status);

    // Mettre à jour la présence toutes les 30 secondes
    setInterval(async () => {
      const currentStatus = await client.fivem.getServerStatus();
      updatePresence(client, currentStatus);
    }, 30000);

    // Nettoyer les sanctions expirées toutes les minutes
    setInterval(async () => {
      await cleanExpiredSanctions(client);
    }, 60000);
  },
};

function updatePresence(client, status) {
  if (status.online) {
    client.user.setPresence({
      activities: [{
        name: `${status.players}/${status.maxPlayers} joueurs`,
        type: ActivityType.Watching
      }],
      status: 'online'
    });
  } else {
    client.user.setPresence({
      activities: [{
        name: 'Serveur hors ligne',
        type: ActivityType.Watching
      }],
      status: 'dnd'
    });
  }
}

async function cleanExpiredSanctions(client) {
  if (!client.db?.enabled) return;
}

