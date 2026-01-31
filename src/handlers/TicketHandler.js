import {
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags
} from 'discord.js';

class TicketHandler {

  /* ===================== CREATE ===================== */
  static async createTicket(interaction, category, client) {
    try {
      if (!interaction.deferred && !interaction.replied) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      }

      const guild = interaction.guild;
      const member = interaction.member;

      const ticketId = `ticket-${Date.now().toString(36)}`;

      const categories = {
        support:   { name: 'Support Technique', emoji: '💻', color: '#5865F2' },
        report:    { name: 'Signalement',       emoji: '⚠️', color: '#ED4245' },
        whitelist: { name: 'Whitelist',         emoji: '✅', color: '#57F287' },
        staff:     { name: 'Candidature Staff', emoji: '👔', color: '#FEE75C' },
        other:     { name: 'Autre',             emoji: '❓', color: '#95A5A6' }
      };

      const info = categories[category] || categories.other;

      const ticketChannel = await guild.channels.create({
        name: `${info.emoji}-${member.user.username}`,
        type: ChannelType.GuildText,
        parent: process.env.CATEGORY_TICKETS,
        topic: `ticketId=${ticketId} | creatorId=${member.id}`,
        permissionOverwrites: [
          { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
          {
            id: member.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.AttachFiles
            ]
          },
          {
            id: process.env.ROLE_STAFF,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.ManageMessages
            ]
          }
        ]
      });

      // DB (optionnelle)
      if (client.db?.createTicket) {
        await client.db.createTicket({
          ticket_id: ticketId,
          channel_id: ticketChannel.id,
          user_id: member.id,
          category,
          subject: info.name
        });
      }

      const embed = new EmbedBuilder()
        .setColor(info.color)
        .setTitle(`${info.emoji} ${info.name}`)
        .setDescription(
          `Bonjour ${member},\n\n` +
          `Votre ticket a bien été créé.\n` +
          `Merci de **décrire clairement votre demande** afin que le staff puisse vous aider rapidement.`
        )
        .addFields(
          { name: '🆔 ID du ticket', value: ticketId, inline: true },
          { name: '📂 Catégorie', value: info.name, inline: true },
          { name: '⏰ Créé le', value: `<t:${Math.floor(Date.now() / 1000)}:F>` }
        )
        .setFooter({ text: 'Utilisez les boutons ci-dessous pour gérer le ticket' })
        .setTimestamp();

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('claim_ticket')
          .setLabel('🙋 Prendre en charge')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('close_ticket')
          .setLabel('🔒 Fermer le ticket')
          .setStyle(ButtonStyle.Danger)
      );

      // ping support
      const supportPing = process.env.ROLE_SUPPORT ? `<@&${process.env.ROLE_SUPPORT}>` : '';
      await ticketChannel.send({
        content: `${member} ${supportPing}`.trim(),
        embeds: [embed],
        components: [row]
      });

      await interaction.editReply({
        content: `✅ Ticket créé avec succès : ${ticketChannel}`,
        flags: MessageFlags.Ephemeral
      });

    } catch (err) {
      console.error('Erreur création ticket:', err);

      if (interaction.deferred || interaction.replied) {
        await interaction.editReply({
          content: '❌ Erreur lors de la création du ticket.',
          flags: MessageFlags.Ephemeral
        }).catch(() => {});
      } else {
        await interaction.reply({
          content: '❌ Erreur lors de la création du ticket.',
          flags: MessageFlags.Ephemeral
        }).catch(() => {});
      }
    }
  }

  /* ===================== CLOSE ===================== */
  static async closeTicket(interaction, client) {
    try {
      if (!interaction.deferred && !interaction.replied) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      }

      // 🔒 STAFF ONLY
      if (!interaction.member.roles.cache.has(process.env.ROLE_STAFF)) {
        if (interaction.deferred || interaction.replied) {
          return interaction.editReply({
            content: '❌ Seul le staff peut fermer un ticket.',
            flags: MessageFlags.Ephemeral
          });
        }
        return interaction.reply({
          content: '❌ Seul le staff peut fermer un ticket.',
          flags: MessageFlags.Ephemeral
        });
      }

      const channel = interaction.channel;

      let ticketId = 'inconnu';
      let ticketUserId = null;

      // topic fallback
      const topic = channel.topic || '';
      const idMatch = topic.match(/ticketId=([^\s|]+)/);
      const userMatch = topic.match(/creatorId=(\d+)/);

      if (idMatch) ticketId = idMatch[1];
      if (userMatch) ticketUserId = userMatch[1];

      // DB fallback (si dispo)
      if (client.db?.pool) {
        const [rows] = await client.db.pool.execute(
          'SELECT * FROM tickets WHERE channel_id = ? AND status = "open"',
          [channel.id]
        );

        if (rows.length > 0) {
          ticketId = rows[0].ticket_id || ticketId;
          ticketUserId = rows[0].user_id || ticketUserId;
          await client.db.closeTicket(ticketId, 'Ticket fermé').catch(() => {});
        }
      }

      const transcript = await this.createTranscriptAll(channel);

      const closeEmbed = new EmbedBuilder()
        .setColor('#ED4245')
        .setTitle('🔒 Ticket fermé')
        .setDescription(`Fermé par ${interaction.user}`)
        .addFields({ name: '🆔 ID', value: ticketId })
        .setTimestamp();

      await interaction.editReply({ embeds: [closeEmbed] });

      // ✅ ENVOI STAFF (TOUJOURS, même si MP fail)
      await this.sendTranscriptToStaff(client, {
        transcript,
        ticketId,
        ticketUserId,
        closedBy: interaction.user
      });

      // ✅ MP USER (si possible)
      if (ticketUserId) {
        try {
          const user = await client.users.fetch(ticketUserId);

          if (transcript.length <= 3500) {
            const embed = new EmbedBuilder()
              .setColor('#5865F2')
              .setTitle('📄 Transcript de votre ticket')
              .setDescription(`Ticket **${ticketId}**`)
              .addFields({
                name: 'Contenu',
                value: '```text\n' + transcript + '\n```'
              })
              .setTimestamp();

            await user.send({ embeds: [embed] });
          } else {
            await user.send({
              content: `📋 Transcript complète de votre ticket **${ticketId}**`,
              files: [{
                attachment: Buffer.from(transcript, 'utf8'),
                name: `ticket-${ticketId}.txt`
              }]
            });
          }
        } catch (e) {
          console.warn('MP transcript impossible (MP fermés / erreur Discord).');
        }
      }

      setTimeout(() => channel.delete().catch(() => {}), 5000);

    } catch (err) {
      console.error('Erreur fermeture ticket:', err);

      if (interaction.deferred || interaction.replied) {
        await interaction.editReply({
          content: '❌ Erreur fermeture ticket.',
          flags: MessageFlags.Ephemeral
        }).catch(() => {});
      } else {
        await interaction.reply({
          content: '❌ Erreur fermeture ticket.',
          flags: MessageFlags.Ephemeral
        }).catch(() => {});
      }
    }
  }

  // ✅ ENVOI TRANSCRIPT STAFF (FORMAT PROPRE)
  static async sendTranscriptToStaff(client, { transcript, ticketId, ticketUserId, closedBy }) {
    try {
      const staffChannelId = process.env.CHANNEL_TRANSCRIPTS;
      if (!staffChannelId) return;

      const staffChannel = await client.channels.fetch(staffChannelId).catch(() => null);
      if (!staffChannel) return;

      if (transcript.length <= 3500) {
        const staffEmbed = new EmbedBuilder()
          .setColor('#2B2D31')
          .setTitle('📁 Transcript Ticket')
          .setDescription(`Ticket **${ticketId}**`)
          .addFields(
            { name: '👤 Utilisateur', value: ticketUserId ? `<@${ticketUserId}>` : 'Inconnu', inline: true },
            { name: '🔒 Fermé par', value: `${closedBy}`, inline: true },
            {
              name: '💬 Conversation',
              value: '```text\n' + transcript + '\n```'
            }
          )
          .setTimestamp();

        await staffChannel.send({ embeds: [staffEmbed] });

      } else {
        const staffEmbed = new EmbedBuilder()
          .setColor('#2B2D31')
          .setTitle('📁 Transcript Ticket')
          .setDescription(`Ticket **${ticketId}**`)
          .addFields(
            { name: '👤 Utilisateur', value: ticketUserId ? `<@${ticketUserId}>` : 'Inconnu', inline: true },
            { name: '🔒 Fermé par', value: `${closedBy}`, inline: true },
            { name: '📎 Transcript', value: 'Voir fichier joint' }
          )
          .setTimestamp();

        await staffChannel.send({
          embeds: [staffEmbed],
          files: [{
            attachment: Buffer.from(transcript, 'utf8'),
            name: `ticket-${ticketId}.txt`
          }]
        });
      }
    } catch (err) {
      console.warn('Erreur envoi transcript staff:', err?.message);
    }
  }

  /* ===================== CLAIM ===================== */
  static async claimTicket(interaction, client) {
    try {
      if (!interaction.member.roles.cache.has(process.env.ROLE_STAFF)) {
        return interaction.reply({
          content: '❌ Staff uniquement.',
          flags: MessageFlags.Ephemeral
        });
      }

      if (client.db?.pool) {
        await client.db.pool.execute(
          'UPDATE tickets SET claimed_by = ? WHERE channel_id = ?',
          [interaction.user.id, interaction.channel.id]
        ).catch(() => {});
      }

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor('#57F287')
            .setTitle('✅ Ticket pris en charge')
            .setDescription(`${interaction.user}`)
        ]
      });

    } catch (err) {
      console.error('Erreur claim ticket:', err);
    }
  }

  /* ===================== TRANSCRIPT ===================== */
  static async createTranscriptAll(channel) {
    let messages = [];
    let lastId;

    while (true) {
      const fetched = await channel.messages.fetch({
        limit: 100,
        ...(lastId ? { before: lastId } : {})
      });

      if (fetched.size === 0) break;

      messages.push(...fetched.values());
      lastId = fetched.last().id;

      if (messages.length >= 2000) break;
    }

    messages.sort((a, b) => a.createdTimestamp - b.createdTimestamp);

    return messages.map(m => {
      const date = new Date(m.createdTimestamp).toLocaleString('fr-FR');
      const content = m.content?.trim() || '[embed / fichier]';
      return `[${date}] ${m.author.tag}: ${content}`;
    }).join('\n');
  }
}

export default TicketHandler;
