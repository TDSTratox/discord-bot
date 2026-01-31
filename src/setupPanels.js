import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} from 'discord.js';

export async function setupTicketPanel(client) {
  const channel = await client.channels.fetch(process.env.CHANNEL_TICKETS);

  const embed = new EmbedBuilder()
    .setColor('#5865F2')
    .setTitle('🎫 Système de Tickets')
    .setDescription(
      'Besoin d’aide ? Cliquez sur un bouton ci-dessous pour ouvrir un ticket.\n\n' +
      '⚠️ **Un seul ticket ouvert par utilisateur**'
    )
    .setFooter({ text: 'Le staff vous répondra rapidement' })
    .setTimestamp();

  const row1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('ticket_support')
      .setLabel('Support')
      .setEmoji('💻')
      .setStyle(ButtonStyle.Primary),

    new ButtonBuilder()
      .setCustomId('ticket_report')
      .setLabel('Report')
      .setEmoji('⚠️')
      .setStyle(ButtonStyle.Danger),

    new ButtonBuilder()
      .setCustomId('ticket_whitelist')
      .setLabel('Whitelist')
      .setEmoji('✅')
      .setStyle(ButtonStyle.Success)
  );

  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('ticket_staff')
      .setLabel('Staff')
      .setEmoji('👔')
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId('ticket_other')
      .setLabel('Autre')
      .setEmoji('❓')
      .setStyle(ButtonStyle.Secondary)
  );

  await channel.send({
    embeds: [embed],
    components: [row1, row2]
  });

  console.log('✅ Panneau tickets (boutons) créé');
}
