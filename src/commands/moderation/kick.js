import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  MessageFlags
} from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Expulser un membre du serveur')
    .addUserOption(option =>
      option.setName('utilisateur')
        .setDescription('Membre à expulser')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('raison')
        .setDescription('Raison de l\'expulsion')
        .setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),

  async execute(interaction) {
    const target = interaction.options.getUser('utilisateur');
    const reason = interaction.options.getString('raison') || 'Aucune raison fournie';
    const member = interaction.guild.members.cache.get(target.id);

    const replyEphemeral = async (message) => {
      if (interaction.replied || interaction.deferred) {
        return interaction.followUp({
          content: message,
          flags: MessageFlags.Ephemeral
        });
      }
      return interaction.reply({
        content: message,
        flags: MessageFlags.Ephemeral
      });
    };

    if (!member) {
      return replyEphemeral('❌ Membre introuvable');
    }

    if (!member.kickable) {
      return replyEphemeral('❌ Je ne peux pas expulser ce membre');
    }

    try {
      // DM utilisateur (optionnel)
      try {
        const dmEmbed = new EmbedBuilder()
          .setColor('#FF0000')
          .setTitle('⚠️ Vous avez été expulsé')
          .setDescription(`Vous avez été expulsé de **${interaction.guild.name}**`)
          .addFields(
            { name: '📝 Raison', value: reason },
            { name: '👮 Modérateur', value: interaction.user.tag }
          )
          .setTimestamp();

        await target.send({ embeds: [dmEmbed] });
      } catch {
        console.warn('⚠️ Impossible d\'envoyer un DM');
      }

      // Kick
      await member.kick(reason);

      // DB sanctions
      await interaction.client.db.addSanction({
        user_id: target.id,
        moderator_id: interaction.user.id,
        type: 'kick',
        reason
      });

      // Logs
      await interaction.client.db.addLog('moderation', {
        user_id: target.id,
        moderator_id: interaction.user.id,
        action: 'kick',
        details: reason
      });

      // Confirmation
      const embed = new EmbedBuilder()
        .setColor('#00FF00')
        .setTitle('✅ Membre expulsé')
        .addFields(
          { name: '👤 Utilisateur', value: target.tag, inline: true },
          { name: '👮 Modérateur', value: interaction.user.tag, inline: true },
          { name: '📝 Raison', value: reason }
        )
        .setTimestamp();

      await interaction.reply({ embeds: [embed] });

    } catch (error) {
      console.error('Erreur kick:', error);
      await replyEphemeral('❌ Une erreur est survenue');
    }
  },
};
