import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('rank')
    .setDescription('Afficher votre niveau XP')
    .addUserOption(option =>
      option.setName('utilisateur')
        .setDescription('Voir le niveau d\'un autre utilisateur')
        .setRequired(false)),

  async execute(interaction) {
    const target = interaction.options.getUser('utilisateur') || interaction.user;
    
    await interaction.deferReply();

    try {
      const rankCard = await interaction.client.xpSystem.createRankCard(target.id);

      if (!rankCard) {
        return interaction.editReply({
          content: '❌ Aucune donnée XP trouvée pour cet utilisateur.'
        });
      }

      await interaction.editReply({ embeds: [rankCard] });

    } catch (error) {
      console.error('Erreur rank:', error);
      await interaction.editReply({
        content: '❌ Erreur lors de la récupération du rang.'
      });
    }
  },
};
