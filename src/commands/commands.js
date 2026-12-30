const { updateStreak } = require('../utils/streak');
const {
  SlashCommandBuilder,
  EmbedBuilder
} = require('discord.js');

const music = require('../music');
const db = require('../database');

const commands = [
  {
    data: new SlashCommandBuilder()
      .setName('play')
      .setDescription('Putar musik')
      .addStringOption(option =>
        option.setName('query')
          .setDescription('Judul lagu atau URL')
          .setRequired(true)
      ),

    async execute(interaction) {
      await interaction.deferReply();

      try {
        const query = interaction.options.getString('query');
        const result = await music.addSong(interaction, query);

        await interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor('#8B5CF6')
              .setTitle('Kirana Music')
              .setDescription(
                `**${result.song.title}**\n` +
                `Durasi: ${result.song.duration}\n` +
                `Posisi antrean: ${result.position}`
              )
              .setFooter({
                text: 'Kirana Music Pro'
              })
          ]
        });
      } catch (error) {
        await interaction.editReply(error.message);
      }
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('search')
      .setDescription('Cari lagu')
      .addStringOption(option =>
        option.setName('query')
          .setDescription('Nama lagu')
          .setRequired(true)
      ),

    async execute(interaction) {
      await interaction.deferReply();

      try {
        const song = await music.searchSong(
          interaction.options.getString('query')
        );

        await interaction.editReply(
          `🎵 **${song.title}**\n${song.url}`
        );
      } catch (error) {
        await interaction.editReply(error.message);
      }
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('skip')
      .setDescription('Lewati lagu'),

    async execute(interaction) {
      const result = music.skip(interaction.guildId);

      await interaction.reply(
        result ? 'Lagu dilewati.' : 'Tidak ada lagu.'
      );
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('stop')
      .setDescription('Hentikan musik'),

    async execute(interaction) {
      music.stop(interaction.guildId);
      await interaction.reply('Musik dihentikan.');
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('pause')
      .setDescription('Jeda musik'),

    async execute(interaction) {
      const result = music.pause(interaction.guildId);

      await interaction.reply(
        result ? 'Musik dijeda.' : 'Tidak dapat menjeda musik.'
      );
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('resume')
      .setDescription('Lanjutkan musik'),

    async execute(interaction) {
      const result = music.resume(interaction.guildId);

      await interaction.reply(
        result ? 'Musik dilanjutkan.' : 'Tidak dapat melanjutkan.'
      );
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('queue')
      .setDescription('Lihat antrean'),

    async execute(interaction) {
      const q = music.getStatus(interaction.guildId);

      if (!q || (!q.current && !q.songs.length)) {
        return interaction.reply('Antrean masih kosong.');
      }

      const current = q.current
        ? `Sedang diputar: **${q.current.title}**\n\n`
        : '';

      const list = q.songs.slice(0, 15)
        .map((song, i) => `${i + 1}. ${song.title}`)
        .join('\n');

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor('#8B5CF6')
            .setTitle('🎧 Kirana Queue')
            .setDescription(current + (list || 'Tidak ada antrean berikutnya.'))
        ]
      });
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('shuffle')
      .setDescription('Acak antrean'),

    async execute(interaction) {
      music.shuffle(interaction.guildId);
      await interaction.reply('🔀 Antrean berhasil diacak.');
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('loop')
      .setDescription('Atur mode pengulangan')
      .addStringOption(option =>
        option.setName('mode')
          .setDescription('Mode loop')
          .setRequired(true)
          .addChoices(
            { name: 'Off', value: 'off' },
            { name: 'Track', value: 'track' }
          )
      ),

    async execute(interaction) {
      const mode = interaction.options.getString('mode');
      music.setLoop(interaction.guildId, mode);

      await interaction.reply(`🔁 Loop mode: **${mode}**`);
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('volume')
      .setDescription('Atur volume')
      .addIntegerOption(option =>
        option.setName('level')
          .setDescription('Volume 1 sampai 100')
          .setMinValue(1)
          .setMaxValue(100)
          .setRequired(true)
      ),

    async execute(interaction) {
      const level = interaction.options.getInteger('level');
      const q = music.getStatus(interaction.guildId);

      music.setVolume(interaction.guildId, level);

      if (q?.player.state.resource?.volume) {
        q.player.state.resource.volume.setVolume(level / 100);
      }

      await interaction.reply(`🔊 Volume: ${level}%`);
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('saveplaylist')
      .setDescription('Simpan antrean ke playlist')
      .addStringOption(option =>
        option.setName('name')
          .setDescription('Nama playlist')
          .setRequired(true)
      ),

    async execute(interaction) {
      const q = music.getStatus(interaction.guildId);

      if (!q || !q.songs.length) {
        return interaction.reply('Antrean kosong.');
      }

      const name = interaction.options.getString('name');

      db.savePlaylist(
        interaction.guildId,
        name,
        q.songs
      );

      await interaction.reply(`💾 Playlist **${name}** disimpan.`);
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('loadplaylist')
      .setDescription('Muat playlist')
      .addStringOption(option =>
        option.setName('name')
          .setDescription('Nama playlist')
          .setRequired(true)
      ),

    async execute(interaction) {
      const name = interaction.options.getString('name');

      const songs = db.getPlaylist(
        interaction.guildId,
        name
      );

      if (!songs) {
        return interaction.reply('Playlist tidak ditemukan.');
      }

      const q = music.getQueue(interaction.guildId);

      q.songs.push(...songs);

      await interaction.reply(
        `📂 Playlist **${name}** dimuat: ${songs.length} lagu.`
      );
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('deleteplaylist')
      .setDescription('Hapus playlist')
      .addStringOption(option =>
        option.setName('name')
          .setDescription('Nama playlist')
          .setRequired(true)
      ),

    async execute(interaction) {
      const name = interaction.options.getString('name');

      db.deletePlaylist(interaction.guildId, name);

      await interaction.reply(`🗑️ Playlist **${name}** dihapus.`);
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('ping')
      .setDescription('Cek koneksi bot'),

    async execute(interaction) {
      await interaction.reply(
        `🏓 Pong! ${interaction.client.ws.ping}ms`
      );
    }
  }
];

module.exports = commands;

