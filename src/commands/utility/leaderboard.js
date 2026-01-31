import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('Afficher le classement XP du serveur')
    .addIntegerOption(option =>
      option.setName('nombre')
        .setDescription('Nombre d\'utilisateurs à afficher')
        .setMinValue(5)
        .setMaxValue(25)
        .setRequired(false)),

  async execute(interaction) {
    const limit = interaction.options.getInteger('nombre') || 10;
    
    await interaction.deferReply();

    try {
      const leaderboard = await interaction.client.xpSystem.getLeaderboard(limit);

      if (leaderboard.length === 0) {
        return interaction.editReply({
          content: '❌ Aucune donnée disponible.'
        });
      }

      const description = leaderboard.map((user, index) => {
        const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
        return `${medal} **${user.username}** - Niveau ${user.level} (${user.xp.toLocaleString()} XP)`;
      }).join('\n');

      const embed = new EmbedBuilder()
        .setColor('#FFD700')
        .setTitle('🏆 Classement XP')
        .setDescription(description)
        .setFooter({ text: `Top ${limit} utilisateurs` })
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });

    } catch (error) {
      console.error('Erreur leaderboard:', error);
      await interaction.editReply({
        content: '❌ Erreur lors de la récupération du classement.'
      });
    }
  },
};
