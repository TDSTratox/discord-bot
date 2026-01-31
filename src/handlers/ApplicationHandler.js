import { EmbedBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } from 'discord.js';

class ApplicationHandler {
  static async startApplication(interaction, type, client) {
    const modal = new ModalBuilder()
      .setCustomId(`application_${type}`)
      .setTitle(`Candidature ${type.charAt(0).toUpperCase() + type.slice(1)}`);

    const questions = this.getQuestions(type);
    const rows = questions.map(q => {
      const input = new TextInputBuilder()
        .setCustomId(q.id)
        .setLabel(q.label)
        .setStyle(q.style || TextInputStyle.Paragraph)
        .setRequired(true)
        .setMinLength(q.minLength || 20)
        .setMaxLength(q.maxLength || 500);
      
      return new ActionRowBuilder().addComponents(input);
    });

    modal.addComponents(...rows);
    await interaction.showModal(modal);
  }

  static getQuestions(type) {
    const questions = {
      staff: [
        { id: 'age', label: 'Votre âge', style: TextInputStyle.Short, minLength: 2, maxLength: 2 },
        { id: 'experience', label: 'Expérience en modération/staff', minLength: 50 },
        { id: 'motivation', label: 'Pourquoi rejoindre notre équipe ?', minLength: 100 },
        { id: 'disponibilite', label: 'Votre disponibilité (jours/heures)', minLength: 30 }
      ],
      faction: [
        { id: 'faction', label: 'Faction souhaitée', style: TextInputStyle.Short, minLength: 3 },
        { id: 'experience', label: 'Expérience RP', minLength: 50 },
        { id: 'motivation', label: 'Pourquoi cette faction ?', minLength: 100 },
        { id: 'scenario', label: 'Décrivez un scénario RP', minLength: 150 }
      ]
    };

    return questions[type] || questions.staff;
  }

  static async processApplicationModal(interaction, client, type) {
    await interaction.deferReply({
      flags: MessageFlags.Ephemeral
    });

    const answers = {};
    const questions = this.getQuestions(type);
    
    questions.forEach(q => {
      answers[q.id] = interaction.fields.getTextInputValue(q.id);
    });

    // Enregistrer dans la DB
    await client.db.query(
      'INSERT INTO applications (user_id, type, answers) VALUES (?, ?, ?)',
      [interaction.user.id, type, JSON.stringify(answers)]
    );

    // Envoyer dans le salon staff
    const channel = await client.channels.fetch(process.env.CHANNEL_CANDIDATURES);
    const embed = new EmbedBuilder()
      .setColor('#5865F2')
      .setTitle(`📝 Candidature ${type.charAt(0).toUpperCase() + type.slice(1)}`)
      .setAuthor({ name: interaction.user.tag, iconURL: interaction.user.displayAvatarURL() })
      .setTimestamp();

    Object.entries(answers).forEach(([key, value]) => {
      const question = questions.find(q => q.id === key);
      embed.addFields({ name: question.label, value: value, inline: false });
    });

    await channel.send({ embeds: [embed] });

    await interaction.editReply({
      content: '✅ Votre candidature a été envoyée ! Vous recevrez une réponse sous peu.',
      flags: MessageFlags.Ephemeral
    });
  }
}

export default ApplicationHandler;
