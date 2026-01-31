import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('status')
    .setDescription('Afficher le status du serveur FiveM'),

  async execute(interaction) {
    await interaction.deferReply();

    try {
      const status = await interaction.client.fivem.getServerStatus();

      const embed = new EmbedBuilder()
        .setColor(status.online ? '#00FF00' : '#FF0000')
        .setTitle('🎮 Status du Serveur FiveM')
        .setDescription(status.serverName)
        .addFields(
          { 
            name: '🟢 Statut', 
            value: status.online ? 'En ligne' : 'Hors ligne', 
            inline: true 
          },
          { 
            name: '👥 Joueurs', 
            value: `${status.players}/${status.maxPlayers}`, 
            inline: true 
          },
          { 
            name: '🎮 Mode', 
            value: status.gametype || 'RP', 
            inline: true 
          }
        )
        .setFooter({ text: 'Mis à jour en temps réel' })
        .setTimestamp();

      if (status.online) {
        embed.addFields({
          name: '🔗 Connexion',
          value: `\`connect ${process.env.FIVEM_SERVER_IP}:${process.env.FIVEM_SERVER_PORT}\``
        });
      }

      await interaction.editReply({ embeds: [embed] });

    } catch (error) {
      console.error('Erreur status:', error);
      await interaction.editReply({ 
        content: '❌ Erreur lors de la récupération du status' 
      });
    }
  },
};
