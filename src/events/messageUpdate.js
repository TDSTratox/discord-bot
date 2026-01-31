import { Events, EmbedBuilder } from 'discord.js';

export default {
  name: Events.MessageUpdate,
  async execute(oldMessage, newMessage, client) {
    if (!newMessage.guild) return;
    if (newMessage.author?.bot) return;
    if (oldMessage.content === newMessage.content) return;

    try {
      await logEditedMessage(oldMessage, newMessage, client);
    } catch (error) {
      console.error('Erreur messageUpdate:', error);
    }
  },
};

async function logEditedMessage(oldMessage, newMessage, client) {
  try {
    const logsChannel = await client.channels.fetch(process.env.CHANNEL_LOGS);
    if (!logsChannel) return;

    const embed = new EmbedBuilder()
      .setColor('#FFA500')
      .setAuthor({ 
        name: newMessage.author.tag, 
        iconURL: newMessage.author.displayAvatarURL({ dynamic: true }) 
      })
      .setTitle('✏️ Message Modifié')
      .addFields(
        { name: '📝 Salon', value: `${newMessage.channel}`, inline: true },
        { name: '👤 Auteur', value: `${newMessage.author}`, inline: true },
        { name: '🔗 Lien', value: `[Voir le message](${newMessage.url})`, inline: true }
      )
      .setTimestamp();

    if (oldMessage.content) {
      embed.addFields({ 
        name: '📋 Avant', 
        value: oldMessage.content.length > 1024 
          ? oldMessage.content.substring(0, 1021) + '...' 
          : oldMessage.content 
      });
    }

    if (newMessage.content) {
      embed.addFields({ 
        name: '✅ Après', 
        value: newMessage.content.length > 1024 
          ? newMessage.content.substring(0, 1021) + '...' 
          : newMessage.content 
      });
    }

    await logsChannel.send({ embeds: [embed] });

  } catch (error) {
    console.error('Erreur log message modifié:', error);
  }
}
