import 'dotenv/config';
import { Client, GatewayIntentBits } from 'discord.js';
import { setupAll } from './setupPanels.js';

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.once('clientReady', async () => {
  console.log(`🔧 Setup connecté en tant que ${client.user.tag}`);
  await setupAll(client);
  process.exit(0);
});

client.login(process.env.DISCORD_TOKEN);
