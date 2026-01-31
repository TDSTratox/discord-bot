import { REST, Routes } from 'discord.js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readdirSync } from 'fs';
import chalk from 'chalk';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const commands = [];
const commandFolders = readdirSync(join(__dirname, 'commands'));

// Charger toutes les commandes
for (const folder of commandFolders) {
  const commandFiles = readdirSync(join(__dirname, 'commands', folder))
    .filter(file => file.endsWith('.js'));

  for (const file of commandFiles) {
    try {
      const command = await import(`./commands/${folder}/${file}`);
      if ('data' in command.default) {
        commands.push(command.default.data.toJSON());
        console.log(chalk.green(`✓ ${command.default.data.name}`));
      }
    } catch (error) {
      console.error(chalk.red(`✗ Erreur chargement ${file}:`), error);
    }
  }
}

const rest = new REST().setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    console.log(chalk.cyan('\n🔄 Déploiement des commandes slash...\n'));

    const data = await rest.put(
      Routes.applicationGuildCommands(process.env.DISCORD_CLIENT_ID, process.env.GUILD_ID),
      { body: commands },
    );

    console.log(chalk.green(`\n✅ ${data.length} commandes déployées avec succès !\n`));
  } catch (error) {
    console.error(chalk.red('❌ Erreur:'), error);
  }
})();
