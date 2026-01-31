import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('Afficher les informations d\'un utilisateur')
    .addUserOption(option =>
      option.setName('utilisateur')
        .setDescription('L\'utilisateur à consulter')
        .setRequired(false)),

  async execute(interaction) {
    const target = interaction.options.getUser('utilisateur') || interaction.user;
    const member = interaction.guild.members.cache.get(target.id);

    await interaction.deferReply();

    try {
      // Récupérer les données de la DB
      const userData = await interaction.client.db.getUser(target.id);
      const sanctions = await interaction.client.db.getSanctionHistory(target.id);
      const xpData = await interaction.client.db.getUserXP(target.id);

      const embed = new EmbedBuilder()
        .setColor('#5865F2')
        .setAuthor({ 
          name: target.tag, 
          iconURL: target.displayAvatarURL({ dynamic: true }) 
        })
        .setThumbnail(target.displayAvatarURL({ dynamic: true, size: 256 }))
        .addFields(
          { name: '🆔 ID', value: target.id, inline: true },
          { name: '📅 Compte créé', value: `<t:${Math.floor(target.createdTimestamp / 1000)}:R>`, inline: true },
          { name: '📥 A rejoint', value: member ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : 'N/A', inline: true }
        )
        .setTimestamp();

      if (member) {
        const roles = member.roles.cache
          .filter(role => role.id !== interaction.guild.id)
          .sort((a, b) => b.position - a.position)
          .map(role => role.toString())
          .slice(0, 10);

        if (roles.length > 0) {
          embed.addFields({ 
            name: `📜 Rôles (${member.roles.cache.size - 1})`, 
            value: roles.join(', ') || 'Aucun'
          });
        }
      }

      if (userData) {
        embed.addFields(
          { 
            name: '✅ Whitelist', 
            value: userData.is_whitelisted ? 'Oui' : 'Non', 
            inline: true 
          },
          { 
            name: '👮 Staff', 
            value: userData.is_staff ? `Oui (${userData.staff_rank || 'N/A'})` : 'Non', 
            inline: true 
          },
          { 
            name: '⚠️ Avertissements', 
            value: userData.warnings.toString(), 
            inline: true 
          }
        );

        if (userData.fivem_license) {
          embed.addFields({
            name: '🎮 License FiveM',
            value: `\`${userData.fivem_license}\``
          });
        }
      }

      if (xpData) {
        embed.addFields({
          name: '⭐ Niveau XP',
          value: `Niveau ${xpData.level} - ${xpData.xp.toLocaleString()} XP`,
          inline: true
        });
      }

      if (sanctions && sanctions.length > 0) {
        const activeSanctions = sanctions.filter(s => s.is_active);
        embed.addFields({
          name: '🚨 Sanctions',
          value: `${activeSanctions.length} active(s) | ${sanctions.length} total`,
          inline: true
        });
      }

      await interaction.editReply({ embeds: [embed] });

    } catch (error) {
      console.error('Erreur userinfo:', error);
      await interaction.editReply({
        content: '❌ Erreur lors de la récupération des informations.'
      });
    }
  },
};
