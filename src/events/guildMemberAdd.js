import { Events, EmbedBuilder } from 'discord.js';
import axios from 'axios';

export default {
  name: Events.GuildMemberAdd,
  async execute(member, client) {
    try {
      console.log(`Nouveau membre: ${member.user.tag}`);

      // Créer l'utilisateur dans la DB
      await client.db.createUser({
        discord_id: member.id,
        username: member.user.tag
      });

      // Vérifier les multi-comptes
      const duplicates = await client.antiSpam.checkDuplicateAccounts(member);
      
      if (duplicates && duplicates.length > 0) {
        await alertDuplicateAccount(member, duplicates, client);
      }

      // Message de bienvenue
      await sendWelcomeMessage(member, client);

      // Log dans le salon approprié
      await logMemberJoin(member, client);

      // Webhook
      if (process.env.WEBHOOK_LOGS_JOINS) {
        await sendJoinWebhook(member);
      }

    } catch (error) {
      console.error('Erreur guildMemberAdd:', error);
    }
  },
};

async function sendWelcomeMessage(member, client) {
  try {
    const channel = member.guild.systemChannel;
    if (!channel) return;

    const embed = new EmbedBuilder()
      .setColor('#00FF00')
      .setTitle('👋 Bienvenue !')
      .setDescription(`Bienvenue ${member} sur **${member.guild.name}** !`)
      .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
      .addFields(
        { name: '📖 Règlement', value: `Lis les règles dans <#${process.env.CHANNEL_REGLES}>`, inline: true },
        { name: '✅ Vérification', value: 'Clique sur le bouton ci-dessous pour te vérifier', inline: true },
        { name: '👥 Membres', value: `Tu es le **${member.guild.memberCount}ème** membre !`, inline: true }
      )
      .setFooter({ text: 'Bon jeu sur le serveur !' })
      .setTimestamp();

    // Ajouter un bouton de vérification
    const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = await import('discord.js');
    
    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('verify')
          .setLabel('✅ Se vérifier')
          .setStyle(ButtonStyle.Success)
      );

    await channel.send({ 
      content: member.toString(),
      embeds: [embed],
      components: [row]
    });

  } catch (error) {
    console.error('Erreur message bienvenue:', error);
  }
}

async function logMemberJoin(member, client) {
  try {
    const logsChannel = await client.channels.fetch(process.env.CHANNEL_LOGS);
    if (!logsChannel) return;

    const embed = new EmbedBuilder()
      .setColor('#00FF00')
      .setAuthor({ 
        name: member.user.tag, 
        iconURL: member.user.displayAvatarURL({ dynamic: true }) 
      })
      .setTitle('📥 Membre Rejoint')
      .addFields(
        { name: '👤 Utilisateur', value: `${member}`, inline: true },
        { name: '🆔 ID', value: member.id, inline: true },
        { name: '📅 Compte créé le', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
        { name: '👥 Nombre de membres', value: member.guild.memberCount.toString(), inline: true }
      )
      .setTimestamp();

    await logsChannel.send({ embeds: [embed] });

    // Log dans la DB
    await client.db.addLog('join', {
      user_id: member.id,
      action: 'member_join',
      details: `${member.user.tag} a rejoint le serveur`
    });

  } catch (error) {
    console.error('Erreur log membre:', error);
  }
}

async function alertDuplicateAccount(member, duplicates, client) {
  try {
    const logsChannel = await client.channels.fetch(process.env.CHANNEL_LOGS);
    if (!logsChannel) return;

    const duplicateList = duplicates.map(d => `<@${d.discord_id}> (${d.username})`).join('\n');

    const embed = new EmbedBuilder()
      .setColor('#FFA500')
      .setTitle('⚠️ Multi-compte Détecté')
      .setDescription(`${member} pourrait avoir des comptes multiples`)
      .addFields(
        { name: '🔍 Comptes similaires détectés', value: duplicateList },
        { name: '📝 Action recommandée', value: 'Vérifier manuellement' }
      )
      .setTimestamp();

    await logsChannel.send({ 
      content: `<@&${process.env.ROLE_MODERATOR}>`,
      embeds: [embed] 
    });

    // Log dans la DB
    await client.db.addLog('security', {
      user_id: member.id,
      action: 'duplicate_account_detected',
      details: `Possibles multi-comptes: ${duplicates.map(d => d.discord_id).join(', ')}`
    });

  } catch (error) {
    console.error('Erreur alerte multi-compte:', error);
  }
}

async function sendJoinWebhook(member) {
  try {
    const embed = new EmbedBuilder()
      .setColor('#00FF00')
      .setAuthor({ 
        name: member.user.tag, 
        iconURL: member.user.displayAvatarURL({ dynamic: true }) 
      })
      .setTitle('Nouveau membre')
      .setDescription(`${member} a rejoint le serveur`)
      .setTimestamp();

    await axios.post(process.env.WEBHOOK_LOGS_JOINS, {
      embeds: [embed.toJSON()]
    });
  } catch (error) {
    console.error('Erreur webhook join:', error);
  }
}
