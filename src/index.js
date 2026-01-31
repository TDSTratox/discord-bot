import { Client, GatewayIntentBits, Collection, Partials } from 'discord.js';
import dotenv from 'dotenv';
dotenv.config();
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readdirSync } from 'fs';
import chalk from 'chalk';
import Database from './database/Database.js';
import FiveMConnector from './fivem/FiveMConnector.js';
import WebServer from './web/WebServer.js';
import XPSystem from './utils/XPSystem.js';
import AntiSpam from './utils/AntiSpam.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class FiveMBot {
  constructor() {
    this.client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildPresences,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.MessageContent,
      ],
      partials: [
        Partials.Channel,
        Partials.Message,
        Partials.User,
        Partials.GuildMember,
        Partials.Reaction,
      ],
    });

    this.client.commands = new Collection();
    this.client.cooldowns = new Collection();
    
    // Systèmes
    this.db = new Database();
    this.fivem = new FiveMConnector(this.client);
    this.webServer = new WebServer(this.client, this.db);
    this.xpSystem = new XPSystem(this.client, this.db);
    this.antiSpam = new AntiSpam(this.client);

    this.client.db = this.db;
    this.client.fivem = this.fivem;
    this.client.xpSystem = this.xpSystem;
    this.client.antiSpam = this.antiSpam;
  }

  async loadCommands() {
    const commandFolders = readdirSync(join(__dirname, 'commands'));

    for (const folder of commandFolders) {
      const commandFiles = readdirSync(join(__dirname, 'commands', folder))
        .filter(file => file.endsWith('.js'));

      for (const file of commandFiles) {
        try {
          const command = await import(`./commands/${folder}/${file}`);
          
          if ('data' in command.default && 'execute' in command.default) {
            this.client.commands.set(command.default.data.name, command.default);
            console.log(chalk.green(`✓ Commande chargée: ${command.default.data.name}`));
          } else {
            console.log(chalk.yellow(`⚠ ${file} manque data ou execute`));
          }
        } catch (error) {
          console.error(chalk.red(`✗ Erreur chargement ${file}:`), error);
        }
      }
    }
  }

  async loadEvents() {
    const eventFiles = readdirSync(join(__dirname, 'events'))
      .filter(file => file.endsWith('.js'));

    for (const file of eventFiles) {
      try {
        const event = await import(`./events/${file}`);
        
        if (event.default.once) {
          this.client.once(event.default.name, (...args) => 
            event.default.execute(...args, this.client)
          );
        } else {
          this.client.on(event.default.name, (...args) => 
            event.default.execute(...args, this.client)
          );
        }
        console.log(chalk.green(`✓ Event chargé: ${event.default.name}`));
      } catch (error) {
        console.error(chalk.red(`✗ Erreur chargement ${file}:`), error);
      }
    }
  }

  async start() {
    console.log(chalk.cyan('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
    console.log(chalk.cyan('  🤖 FiveM Discord Bot v2.0'));
    console.log(chalk.cyan('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
    
    try {
      if (process.env.USE_DATABASE === 'true') {
        console.log(chalk.blue('\n📊 Connexion à la base de données...'));
        await this.db.connect();
        console.log(chalk.green('✓ Base de données connectée'));
      } else {
        console.log(chalk.yellow('⚠ Base de données désactivée'));
        this.client.db = null;
      }

      // Chargement des commandes
      console.log(chalk.blue('\n⚡ Chargement des commandes...'));
      await this.loadCommands();
      console.log(chalk.green(`✓ ${this.client.commands.size} commandes chargées`));

      // Chargement des events
      console.log(chalk.blue('\n📡 Chargement des events...'));
      await this.loadEvents();
      console.log(chalk.green('✓ Events chargés'));

      // Démarrage du serveur web
      if (process.env.WEB_PORT && Number(process.env.WEB_PORT) > 0) {
        console.log(chalk.blue('\n🌐 Démarrage du serveur web...'));
        await this.webServer.start();
        console.log(chalk.green(`✓ Serveur web démarré sur le port ${process.env.WEB_PORT}`));
      }

      // Connexion Discord
      console.log(chalk.blue('\n🔐 Connexion à Discord...'));
      await this.client.login(process.env.DISCORD_TOKEN);
      
    } catch (error) {
      console.error(chalk.red('\n✗ Erreur de démarrage:'), error);
      process.exit(1);
    }
  }
}

// Gestion des erreurs non capturées
process.on('unhandledRejection', error => {
  console.error(chalk.red('Unhandled promise rejection:'), error);
});

process.on('uncaughtException', error => {
  console.error(chalk.red('Uncaught exception:'), error);
});

// Démarrage du bot
const bot = new FiveMBot();
bot.start();

export default bot;
