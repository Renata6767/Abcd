
require('dotenv').config();

const {
  Client,
  GatewayIntentBits,
  Events
} = require('discord.js');

const { initDatabase } = require('./database');
const commands = require('./commands/commands');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates
  ]
});

client.once(Events.ClientReady, readyClient => {
  console.log('==============================');
  console.log('      KIRANA MUSIC PRO');
  console.log('==============================');

  console.log(`Bot: ${readyClient.user.tag}`);
  console.log('Status: Online');

  readyClient.user.setActivity('Kirana Music Pro');
});

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const command = commands.find(
    cmd => cmd.data.name === interaction.commandName
  );

  if (!command) return;

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error(error);

    const message = 'Terjadi kesalahan saat menjalankan command.';

    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(message).catch(() => {});
    } else {
      await interaction.reply({
        content: message,
        ephemeral: true
      }).catch(() => {});
    }
  }
});

async function start() {
  if (!process.env.BOT_TOKEN) {
    throw new Error('BOT_TOKEN belum diatur.');
  }

  await initDatabase();
  await client.login(process.env.BOT_TOKEN);
}

start().catch(console.error);

