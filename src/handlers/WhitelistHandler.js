import { 
  EmbedBuilder, 
  ModalBuilder, 
  TextInputBuilder, 
  TextInputStyle, 
  ActionRowBuilder 
} from 'discord.js';

import { MessageFlags } from 'discord.js';

class WhitelistHandler {
  static async handleWhitelistRequest(interaction, client) {
    try {
      // Vérifier si l'utilisateur est déjà whitelisted
      const user = await client.db.getUser(interaction.user.id);
      
      if (user && user.is_whitelisted) {
        return interaction.reply({
          content: '✅ Vous êtes déjà whitelist !',
          flags: MessageFlags.Ephemeral
        });
      }

      // Vérifier s'il y a déjà une demande en cours
      const [existing] = await client.db.pool.execute(
        'SELECT * FROM whitelist_requests WHERE user_id = ? AND status = "pending"',
        [interaction.user.id]
      );

      if (existing.length > 0) {
        return interaction.reply({
          content: '⏳ Vous avez déjà une demande de whitelist en cours de traitement.',
          flags: MessageFlags.Ephemeral
        });
      }

      // Créer le modal
      const modal = new ModalBuilder()
        .setCustomId('whitelist_modal')
        .setTitle('Demande de Whitelist');

      const licenseInput = new TextInputBuilder()
        .setCustomId('fivem_license')
        .setLabel('Votre License FiveM')
        .setPlaceholder('license:xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx')
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMinLength(50)
        .setMaxLength(70);

      const ageInput = new TextInputBuilder()
        .setCustomId('age')
        .setLabel('Votre âge')
        .setPlaceholder('18')
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMinLength(2)
        .setMaxLength(2);

      const experienceInput = new TextInputBuilder()
        .setCustomId('experience')
        .setLabel('Expérience RP (décrivez brièvement)')
        .setPlaceholder('J\'ai joué sur...')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true)
        .setMinLength(50)
        .setMaxLength(500);

      const motivationInput = new TextInputBuilder()
        .setCustomId('motivation')
        .setLabel('Pourquoi voulez-vous rejoindre notre serveur ?')
        .setPlaceholder('Je souhaite rejoindre car...')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true)
        .setMinLength(50)
        .setMaxLength(500);

      const row1 = new ActionRowBuilder().addComponents(licenseInput);
      const row2 = new ActionRowBuilder().addComponents(ageInput);
      const row3 = new ActionRowBuilder().addComponents(experienceInput);
      const row4 = new ActionRowBuilder().addComponents(motivationInput);

      modal.addComponents(row1, row2, row3, row4);

      await interaction.showModal(modal);

    } catch (error) {
  console.error('Erreur whitelist request:', error);

  if (interaction.replied || interaction.deferred) {
    await interaction.followUp({
      content: '❌ Une erreur est survenue.',
      flags: MessageFlags.Ephemeral
    });
  } else {
    await interaction.reply({
      content: '❌ Une erreur est survenue.',
      flags: MessageFlags.Ephemeral
    });
  }
}

  }

  static async processWhitelistModal(interaction, client) {
    try {
      const license = interaction.fields.getTextInputValue('fivem_license');
      const age = interaction.fields.getTextInputValue('age');
      const experience = interaction.fields.getTextInputValue('experience');
      const motivation = interaction.fields.getTextInputValue('motivation');

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      // Vérifier le format de la license
      if (!license.startsWith('license:')) {
        return interaction.editReply({
          content: '❌ Format de license invalide. Elle doit commencer par "license:"',
          flags: MessageFlags.Ephemeral
        });
      }

      // Vérifier l'âge
      if (parseInt(age) < 16) {
        return interaction.editReply({
          content: '❌ Vous devez avoir au moins 16 ans pour rejoindre le serveur.',
          flags: MessageFlags.Ephemeral
        });
      }

      // Enregistrer la demande
      await client.db.createWhitelistRequest({
        user_id: interaction.user.id,
        discord_username: interaction.user.tag,
        fivem_license: license
      });

      // Envoyer dans le salon staff
      const staffChannel = await client.channels.fetch(process.env.CHANNEL_CANDIDATURES);
      
      const embed = new EmbedBuilder()
        .setColor('#FFA500')
        .setTitle('📝 Nouvelle Demande de Whitelist')
        .setAuthor({ 
          name: interaction.user.tag, 
          iconURL: interaction.user.displayAvatarURL({ dynamic: true }) 
        })
        .addFields(
          { name: '👤 Utilisateur', value: `${interaction.user}`, inline: true },
          { name: '🎂 Âge', value: age, inline: true },
          { name: '🎮 License FiveM', value: `\`${license}\``, inline: false },
          { name: '📖 Expérience RP', value: experience, inline: false },
          { name: '💭 Motivation', value: motivation, inline: false }
        )
        .setFooter({ text: `ID: ${interaction.user.id}` })
        .setTimestamp();

      const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = await import('discord.js');
      
      const row = new ActionRowBuilder()
        .addComponents(
          new ButtonBuilder()
            .setCustomId(`whitelist_approve_${interaction.user.id}`)
            .setLabel('✅ Approuver')
            .setStyle(ButtonStyle.Success),
          new ButtonBuilder()
            .setCustomId(`whitelist_reject_${interaction.user.id}`)
            .setLabel('❌ Refuser')
            .setStyle(ButtonStyle.Danger)
        );

      await staffChannel.send({ 
        content: `<@&${process.env.ROLE_STAFF}>`,
        embeds: [embed],
        components: [row]
      });

      // Répondre à l'utilisateur
      await interaction.editReply({
        content: '✅ Votre demande de whitelist a été envoyée ! Vous recevrez une réponse sous peu.',
        flags: MessageFlags.Ephemeral
      });

      // Log
      await client.db.addLog('whitelist', {
        user_id: interaction.user.id,
        action: 'whitelist_request_submitted',
        details: `Demande soumise avec license: ${license}`
      });

    } catch (error) {
      console.error('Erreur process whitelist:', error);
      await interaction.editReply({
        content: '❌ Une erreur est survenue lors du traitement de votre demande.',
        flags: MessageFlags.Ephemeral
      });
    }
  }

  static async approveWhitelist(interaction, userId, client) {
    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      // Mettre à jour la DB
      const [request] = await client.db.pool.execute(
        'SELECT * FROM whitelist_requests WHERE user_id = ? AND status = "pending" ORDER BY created_at DESC LIMIT 1',
        [userId]
      );

      if (request.length === 0) {
        return interaction.editReply({
          content: '❌ Aucune demande en attente trouvée.',
          flags: MessageFlags.Ephemeral
        });
      }

      // Approuver
      await client.db.pool.execute(
        'UPDATE whitelist_requests SET status = "approved", approved_by = ?, processed_at = NOW() WHERE id = ?',
        [interaction.user.id, request[0].id]
      );

      // Mettre à jour l'utilisateur
      await client.db.pool.execute(
        'UPDATE users SET is_whitelisted = TRUE, fivem_license = ? WHERE discord_id = ?',
        [request[0].fivem_license, userId]
      );

      // Ajouter le rôle
      const member = await interaction.guild.members.fetch(userId);
      const whitelistRole = interaction.guild.roles.cache.get(process.env.ROLE_WHITELIST);
      
      if (whitelistRole) {
        await member.roles.add(whitelistRole);
      }

      // Notifier l'utilisateur
      try {
        const user = await client.users.fetch(userId);
        const dmEmbed = new EmbedBuilder()
          .setColor('#00FF00')
          .setTitle('✅ Whitelist Approuvée !')
          .setDescription(
            `Félicitations ! Votre demande de whitelist a été approuvée.\n\n` +
            `Vous pouvez maintenant vous connecter au serveur FiveM :\n` +
            `\`connect ${process.env.FIVEM_SERVER_IP}:${process.env.FIVEM_SERVER_PORT}\``
          )
          .setTimestamp();

        await user.send({ embeds: [dmEmbed] });
      } catch (error) {
        console.log('Impossible d\'envoyer un DM');
      }

      // Mettre à jour le message
      const embed = interaction.message.embeds[0];
      const newEmbed = EmbedBuilder.from(embed)
        .setColor('#00FF00')
        .setFooter({ text: `Approuvé par ${interaction.user.tag}` });

      await interaction.message.edit({ 
        embeds: [newEmbed],
        components: []
      });

      await interaction.editReply({
        content: '✅ Whitelist approuvée avec succès !',
        flags: MessageFlags.Ephemeral
      });

      // Log
      await client.db.addLog('whitelist', {
        user_id: userId,
        moderator_id: interaction.user.id,
        action: 'whitelist_approved',
        details: `Approuvé par ${interaction.user.tag}`
      });

    } catch (error) {
      console.error('Erreur approve whitelist:', error);
    }
  }

  static async rejectWhitelist(interaction, userId, reason, client) {
    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      // Mettre à jour la DB
      const [request] = await client.db.pool.execute(
        'SELECT * FROM whitelist_requests WHERE user_id = ? AND status = "pending" ORDER BY created_at DESC LIMIT 1',
        [userId]
      );

      if (request.length === 0) {
        return interaction.editReply({
          content: '❌ Aucune demande en attente trouvée.',
          flags: MessageFlags.Ephemeral
        });
      }

      // Refuser
      await client.db.pool.execute(
        'UPDATE whitelist_requests SET status = "rejected", approved_by = ?, rejection_reason = ?, processed_at = NOW() WHERE id = ?',
        [interaction.user.id, reason, request[0].id]
      );

      // Notifier l'utilisateur
      try {
        const user = await client.users.fetch(userId);
        const dmEmbed = new EmbedBuilder()
          .setColor('#FF0000')
          .setTitle('❌ Whitelist Refusée')
          .setDescription(
            `Malheureusement, votre demande de whitelist a été refusée.\n\n` +
            `**Raison:** ${reason || 'Non spécifiée'}\n\n` +
            `Vous pouvez retenter votre chance dans 7 jours.`
          )
          .setTimestamp();

        await user.send({ embeds: [dmEmbed] });
      } catch (error) {
        console.log('Impossible d\'envoyer un DM');
      }

      // Mettre à jour le message
      const embed = interaction.message.embeds[0];
      const newEmbed = EmbedBuilder.from(embed)
        .setColor('#FF0000')
        .setFooter({ text: `Refusé par ${interaction.user.tag}` });

      await interaction.message.edit({ 
        embeds: [newEmbed],
        components: []
      });

      await interaction.editReply({
        content: '✅ Whitelist refusée.',
        flags: MessageFlags.Ephemeral
      });

      // Log
      await client.db.addLog('whitelist', {
        user_id: userId,
        moderator_id: interaction.user.id,
        action: 'whitelist_rejected',
        details: `Refusé par ${interaction.user.tag}: ${reason}`
      });

    } catch (error) {
      console.error('Erreur reject whitelist:', error);
    }
  }
}

export default WhitelistHandler;
