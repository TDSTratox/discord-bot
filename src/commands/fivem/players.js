import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('players')
    .setDescription('Afficher la liste des joueurs connectés sur FiveM'),

  async execute(interaction) {
    await interaction.deferReply();

    try {
      const players = await interaction.client.fivem.getPlayers();

      if (players.length === 0) {
        return interaction.editReply({
          content: '❌ Aucun joueur connecté actuellement.'
        });
      }

      const playerList = players
        .map((p, i) => `${i + 1}. **${p.name}** (ID: ${p.id} | Ping: ${p.ping}ms)`)
        .join('\n');

      const embed = new EmbedBuilder()
        .setColor('#00FF00')
        .setTitle('👥 Joueurs Connectés')
        .setDescription(playerList || 'Aucun joueur')
        .addFields({
          name: '📊 Total',
          value: `${players.length} joueur(s) connecté(s)`
        })
        .setFooter({ text: 'Liste mise à jour' })
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });

    } catch (error) {
      console.error('Erreur players:', error);
      await interaction.editReply({
        content: '❌ Erreur lors de la récupération des joueurs.'
      });
    }
  },
};
