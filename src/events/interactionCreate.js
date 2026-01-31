import { Events, InteractionType, EmbedBuilder, MessageFlags } from 'discord.js';

export default {
  name: Events.InteractionCreate,
  async execute(interaction, client) {

    // ✅ SLASH COMMANDS
    if (interaction.isChatInputCommand()) {
      await handleCommand(interaction, client);
    }

    // ✅ BOUTONS
    else if (interaction.isButton()) {
      await handleButton(interaction, client);
    }

    // ✅ SELECT MENUS
    else if (interaction.isStringSelectMenu()) {
      await handleSelectMenu(interaction, client);
    }

    // ✅ MODALS
    else if (interaction.isModalSubmit()) {
      await handleModal(interaction, client);
    }
  },
};


async function handleCommand(interaction, client) {
  const command = client.commands.get(interaction.commandName);

  if (!command) {
    console.error(`Commande non trouvée: ${interaction.commandName}`);
    return;
  }

  // Vérifier les cooldowns
  const { cooldowns } = client;

  if (!cooldowns.has(command.data.name)) {
    cooldowns.set(command.data.name, new Map());
  }

  const now = Date.now();
  const timestamps = cooldowns.get(command.data.name);
  const cooldownAmount = (command.cooldown || 3) * 1000;

  if (timestamps.has(interaction.user.id)) {
    const expirationTime = timestamps.get(interaction.user.id) + cooldownAmount;

    if (now < expirationTime) {
      const timeLeft = (expirationTime - now) / 1000;
      return interaction.reply({
        content: `⏱️ Veuillez attendre ${timeLeft.toFixed(1)}s avant de réutiliser \`${command.data.name}\``,
        flags: MessageFlags.Ephemeral
      });
    }
  }

  timestamps.set(interaction.user.id, now);
  setTimeout(() => timestamps.delete(interaction.user.id), cooldownAmount);

  // Exécuter la commande
  try {
    await command.execute(interaction);

    // Log de la commande
    await client.db.addLog('command', {
      user_id: interaction.user.id,
      action: interaction.commandName,
      details: JSON.stringify(interaction.options.data)
    });

  } catch (error) {
    console.error(`Erreur commande ${interaction.commandName}:`, error);
    
    const errorEmbed = new EmbedBuilder()
      .setColor('#FF0000')
      .setTitle('❌ Erreur')
      .setDescription('Une erreur est survenue lors de l\'exécution de cette commande.')
      .setTimestamp();

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
    } else {
      await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
    }
  }
}

async function handleButton(interaction, client) {
  const [action, ...params] = interaction.customId.split('_');

  try {
    switch (action) {
      case 'ticket':
        await handleTicketButton(interaction, client, params);
        break;
      
      case 'whitelist':
        await handleWhitelistButton(interaction, client, params);
        break;
      
      case 'application':
        await handleApplicationButton(interaction, client, params);
        break;
      
      case 'close':
        await handleCloseButton(interaction, client, params);
        break;
      
      case 'claim':
        await handleClaimButton(interaction, client, params);
        break;

      case 'verify':
        await handleVerifyButton(interaction, client, params);
        break;

      default:
        await interaction.reply({ 
          content: '❌ Action inconnue', 
          flags: MessageFlags.Ephemeral
        });
    }
  } catch (error) {
    console.error('Erreur bouton:', error);
    await interaction.reply({ 
      content: '❌ Une erreur est survenue', 
      flags: MessageFlags.Ephemeral
    });
  }
}

async function handleTicketButton(interaction, client, params) {
  const category = params[0];

  let existingTicket = null;

  // Vérifier si l'utilisateur a déjà un ticket ouvert
  if (client.db) {
    existingTicket = await client.db.getActiveTicket(interaction.user.id);
  }

  if (existingTicket) {
    return interaction.reply({
      content: `❌ Vous avez déjà un ticket ouvert : <#${existingTicket.channel_id}>`,
      flags: MessageFlags.Ephemeral
    });
  }

  // UNE SEULE réponse ici
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  // Créer le ticket
  const { default: TicketHandler } = await import('../handlers/TicketHandler.js');
  await TicketHandler.createTicket(interaction, category, client);
}


async function handleWhitelistButton(interaction, client, params) {
  // Importer le module de whitelist
  const whitelistModule = await import('../handlers/WhitelistHandler.js');
  await whitelistModule.default.handleWhitelistRequest(interaction, client);
}

async function handleApplicationButton(interaction, client, params) {
  const type = params[0];
  
  // Importer le module de candidatures
  const applicationModule = await import('../handlers/ApplicationHandler.js');
  await applicationModule.default.startApplication(interaction, type, client);
}

async function handleCloseButton(interaction, client, params) {
  const ticketModule = await import('../handlers/TicketHandler.js');
  await ticketModule.default.closeTicket(interaction, client);
}

async function handleClaimButton(interaction, client, params) {
  const ticketModule = await import('../handlers/TicketHandler.js');
  await ticketModule.default.claimTicket(interaction, client);
}

async function handleVerifyButton(interaction, client, params) {
  // Système de vérification
  const role = interaction.guild.roles.cache.get(process.env.ROLE_VERIFIED);
  
  if (!role) {
    return interaction.reply({
      content: '❌ Rôle de vérification non configuré',
      flags: MessageFlags.Ephemeral
    });
  }

  if (interaction.member.roles.cache.has(role.id)) {
    return interaction.reply({
      content: '✅ Vous êtes déjà vérifié',
      flags: MessageFlags.Ephemeral
    });
  }

  await interaction.member.roles.add(role);
  
  await interaction.reply({
    content: '✅ Vous êtes maintenant vérifié ! Bienvenue sur le serveur.',
    flags: MessageFlags.Ephemeral
  });

  // Log
  await client.db.addLog('verification', {
    user_id: interaction.user.id,
    action: 'verified',
    details: 'Utilisateur vérifié via bouton'
  });
}

async function handleSelectMenu(interaction, client) {
  const [action, ...params] = interaction.customId.split('_');

  try {
    switch (action) {
      case 'ticketcategory':
        const category = interaction.values[0];
        await handleTicketButton(interaction, client, [category]);
        break;

      default:
        await interaction.reply({ 
          content: '❌ Menu inconnu', 
          flags: MessageFlags.Ephemeral
        });
    }
  } catch (error) {
    console.error('Erreur menu:', error);
  }
}

async function handleModal(interaction, client) {
  const [action, ...params] = interaction.customId.split('_');

  try {
    switch (action) {
      case 'whitelist':
        const whitelistModule = await import('../handlers/WhitelistHandler.js');
        await whitelistModule.default.processWhitelistModal(interaction, client);
        break;

      case 'application':
        const applicationModule = await import('../handlers/ApplicationHandler.js');
        await applicationModule.default.processApplicationModal(interaction, client, params[0]);
        break;

      default:
        await interaction.reply({ 
          content: '❌ Modal inconnu', 
          flags: MessageFlags.Ephemeral
        });
    }
  } catch (error) {
    console.error('Erreur modal:', error);
  }
}
