import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Afficher la liste des commandes'),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor('#5865F2')
      .setTitle('📚 Liste des Commandes')
      .setDescription('Voici toutes les commandes disponibles')
      .addFields(
        {
          name: '👮 Modération',
          value: '`/kick` - Expulser un membre\n' +
                 '`/ban` - Bannir un membre\n' +
                 '`/mute` - Mute un membre\n' +
                 '`/warn` - Avertir un membre\n' +
                 '`/clear` - Supprimer des messages',
          inline: false
        },
        {
          name: '🎮 FiveM',
          value: '`/status` - Status du serveur\n' +
                 '`/players` - Joueurs connectés\n' +
                 '`/whitelist` - Gérer la whitelist\n' +
                 '`/link` - Lier Discord ↔ FiveM',
          inline: false
        },
        {
          name: '🎫 Support',
          value: '`/ticket` - Créer un ticket\n' +
                 '`/close` - Fermer un ticket\n' +
                 '`/claim` - Prendre en charge',
          inline: false
        },
        {
          name: '📊 Utilitaires',
          value: '`/help` - Cette commande\n' +
                 '`/rules` - Règlement du serveur\n' +
                 '`/rank` - Voir votre niveau\n' +
                 '`/leaderboard` - Top XP\n' +
                 '`/userinfo` - Infos utilisateur',
          inline: false
        },
        {
          name: '🏆 Gangs',
          value: '`/gang create` - Créer un gang\n' +
                 '`/gang info` - Infos du gang\n' +
                 '`/gang invite` - Inviter un membre',
          inline: false
        }
      )
      .setFooter({ text: 'Utilisez /commande pour plus de détails' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
