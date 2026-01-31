import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Bannir un membre du serveur')
    .addUserOption(option =>
      option.setName('utilisateur')
        .setDescription('Membre à bannir')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('raison')
        .setDescription('Raison du bannissement')
        .setRequired(false))
    .addIntegerOption(option =>
      option.setName('duree')
        .setDescription('Durée en jours (0 = permanent)')
        .setMinValue(0)
        .setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  async execute(interaction) {
    const target = interaction.options.getUser('utilisateur');
    const reason = interaction.options.getString('raison') || 'Aucune raison fournie';
    const duration = interaction.options.getInteger('duree') || 0;
    const member = interaction.guild.members.cache.get(target.id);

    if (member && !member.bannable) {
      return interaction.reply({ 
        content: '❌ Je ne peux pas bannir ce membre', 
        flags: MessageFlags.Ephemeral
      });
    }

    try {
      await interaction.deferReply();

      // Calculer la date d'expiration
      const expiresAt = duration > 0 
        ? new Date(Date.now() + duration * 24 * 60 * 60 * 1000) 
        : null;

      // Envoyer un DM
      try {
        const dmEmbed = new EmbedBuilder()
          .setColor('#FF0000')
          .setTitle('⛔ Vous avez été banni')
          .setDescription(`Vous avez été banni de **${interaction.guild.name}**`)
          .addFields(
            { name: '📝 Raison', value: reason },
            { name: '👮 Modérateur', value: interaction.user.tag },
            { name: '⏰ Durée', value: duration > 0 ? `${duration} jours` : 'Permanent' }
          )
          .setTimestamp();

        await target.send({ embeds: [dmEmbed] });
      } catch (error) {
        console.log('Impossible d\'envoyer un DM');
      }

      // Bannir
      await interaction.guild.members.ban(target, { 
        reason: `${reason} - Par ${interaction.user.tag}` 
      });

      // Enregistrer dans la DB
      await interaction.client.db.addSanction({
        user_id: target.id,
        moderator_id: interaction.user.id,
        type: 'ban',
        reason: reason,
        duration: duration > 0 ? duration * 86400 : null,
        expires_at: expiresAt
      });

      // Si ban FiveM activé
      const user = await interaction.client.db.getUser(target.id);
      if (user && user.fivem_license) {
        await interaction.client.fivem.banPlayer(
          user.fivem_license, 
          reason, 
          duration > 0 ? duration * 86400 : 0
        );
      }

      // Log
      await interaction.client.db.addLog('moderation', {
        user_id: target.id,
        moderator_id: interaction.user.id,
        action: 'ban',
        details: `${reason} - Durée: ${duration > 0 ? duration + ' jours' : 'permanent'}`
      });

      const embed = new EmbedBuilder()
        .setColor('#00FF00')
        .setTitle('✅ Membre Banni')
        .addFields(
          { name: '👤 Utilisateur', value: target.tag, inline: true },
          { name: '👮 Modérateur', value: interaction.user.tag, inline: true },
          { name: '⏰ Durée', value: duration > 0 ? `${duration} jours` : 'Permanent', inline: true },
          { name: '📝 Raison', value: reason, inline: false }
        )
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });

      // Si ban temporaire, créer un job pour unban
      if (duration > 0) {
        setTimeout(async () => {
          try {
            await interaction.guild.members.unban(target.id);
            await interaction.client.db.addLog('moderation', {
              user_id: target.id,
              action: 'auto_unban',
              details: 'Ban temporaire expiré'
            });
          } catch (error) {
            console.error('Erreur unban auto:', error);
          }
        }, duration * 24 * 60 * 60 * 1000);
      }

    } catch (error) {
      console.error('Erreur ban:', error);
      await interaction.editReply({ 
        content: '❌ Une erreur est survenue'
      });
    }
  },
};
