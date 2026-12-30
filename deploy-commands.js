
require('dotenv').config();

const {
  REST,
  Routes
} = require('discord.js');

const commands = require('./src/commands/commands');

const rest = new REST({ version: '10' })
  .setToken(process.env.BOT_TOKEN);

async function deploy() {
  const body = commands.map(command =>
    command.data.toJSON()
  );

  const clientId = process.env.CLIENT_ID;
  const guildId = process.env.GUILD_ID;

  if (!clientId) {
    throw new Error('CLIENT_ID belum diatur.');
  }

  if (guildId) {
    await rest.put(
      Routes.applicationGuildCommands(clientId, guildId),
      { body }
    );

    console.log('Guild commands berhasil didaftarkan.');
  } else {
    await rest.put(
      Routes.applicationCommands(clientId),
      { body }
    );

    console.log('Global commands berhasil didaftarkan.');
  }
}

deploy().catch(console.error);

