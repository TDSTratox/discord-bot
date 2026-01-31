import { Events } from 'discord.js';

export default {
  name: Events.MessageCreate,
  async execute(message, client) {
    // Ignorer les bots
    if (message.author.bot) return;

    // Ignorer les messages en DM
    if (!message.guild) return;

    try {
      if (process.env.PREFIX && message.content.startsWith(process.env.PREFIX)) {
          await handlePrefixCommand(message, client);
      }

      // Système XP
      await client.xpSystem.addXP(message.author.id, message.channel.id);

      // Commandes avec préfixe (optionnel, en complément des slash commands)
      if (message.content.startsWith(process.env.PREFIX)) {
        await handlePrefixCommand(message, client);
      }

      // Réponses automatiques
      await handleAutoResponses(message, client);

    } catch (error) {
      console.error('Erreur messageCreate:', error);
    }
  },
};

async function handlePrefixCommand(message, client) {
  const args = message.content.slice(process.env.PREFIX.length).trim().split(/ +/);
  const commandName = args.shift().toLowerCase();

  // Commandes rapides avec préfixe
  const prefixCommands = {
    'help': async () => {
      await message.reply('💡 Utilisez `/help` pour voir toutes les commandes disponibles.');
    },
    
    'ping': async () => {
      const ping = client.ws.ping;
      await message.reply(`🏓 Pong! Latence: ${ping}ms`);
    },
    
    'status': async () => {
      const status = await client.fivem.getServerStatus();
      await message.reply(
        `🎮 Serveur: ${status.online ? '🟢 En ligne' : '🔴 Hors ligne'}\n` +
        `👥 Joueurs: ${status.players}/${status.maxPlayers}`
      );
    },
    
    'players': async () => {
      const players = await client.fivem.getPlayers();
      if (players.length === 0) {
        return message.reply('❌ Aucun joueur connecté');
      }
      
      const list = players.map((p, i) => `${i + 1}. ${p.name} (ID: ${p.id})`).join('\n');
      await message.reply(`👥 **Joueurs en ligne (${players.length}):**\n${list}`);
    }
  };

  if (prefixCommands[commandName]) {
    await prefixCommands[commandName]();
  }
}

const autoReplyCooldown = new Set();

async function handleAutoResponses(message, client) {
  if (autoReplyCooldown.has(message.author.id)) return;

  const content = message.content.toLowerCase();

  const autoResponses = {
    'ip': async () => {
      await message.reply(
        `🌐 **IP du serveur:**\n\`connect ${process.env.FIVEM_SERVER_IP}:${process.env.FIVEM_SERVER_PORT}\``
      );
    },
    'discord': async () => {
      const invite = await message.guild.invites.create(message.channel, {
        maxAge: 0,
        maxUses: 0
      });
      await message.reply(`📱 **Lien Discord:** ${invite.url}`);
    }
  };

  for (const [keyword, response] of Object.entries(autoResponses)) {
    if (content.includes(keyword)) {
      autoReplyCooldown.add(message.author.id);
      await response();

      setTimeout(() => {
        autoReplyCooldown.delete(message.author.id);
      }, 30_000); // 30s cooldown

      break;
    }
  }
}

