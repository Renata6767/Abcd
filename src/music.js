
const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  NoSubscriberBehavior,
  VoiceConnectionStatus,
  entersState
} = require('@discordjs/voice');

const play = require('play-dl');

const ytdlPromise = import('@distube/ytdl-core');

const ytClientPromise = ytdlPromise.then(
  ({ Ytdl }) => new Ytdl()
);
const queues = new Map();

function getQueue(guildId) {
  if (!queues.has(guildId)) {
    queues.set(guildId, {
      songs: [],
      player: createAudioPlayer({
        behaviors: {
          noSubscriber: NoSubscriberBehavior.Pause
        }
      }),
      connection: null,
      textChannel: null,
      playing: false,
      loop: 'off',
      volume: 80
    });

    const q = queues.get(guildId);

    q.player.on(AudioPlayerStatus.Idle, () => {
      if (q.loop === 'track' && q.current) {
        q.songs.unshift(q.current);
      }

      if (q.songs.length > 0) {
        playNext(guildId);
      } else {
        q.playing = false;
        q.current = null;
      }
    });

    q.player.on('error', error => {
      console.error('[PLAYER]', error.message);
      q.playing = false;
      q.current = null;
      playNext(guildId);
    });
  }

  return queues.get(guildId);
}

async function connect(interaction) {
  const voice = interaction.member.voice.channel;

  if (!voice) {
    throw new Error('Masuk voice channel terlebih dahulu.');
  }

  const q = getQueue(interaction.guildId);

  if (
    q.connection &&
    q.connection.joinConfig.channelId !== voice.id
  ) {
    throw new Error('Player sedang digunakan di voice channel lain.');
  }

  if (!q.connection) {
    q.connection = joinVoiceChannel({
      channelId: voice.id,
      guildId: interaction.guildId,
      adapterCreator: interaction.guild.voiceAdapterCreator,
      selfDeaf: true
    });

    q.connection.subscribe(q.player);

    q.connection.on(
      VoiceConnectionStatus.Disconnected,
      () => {
        q.connection = null;
      }
    );
  }

  await entersState(
    q.connection,
    VoiceConnectionStatus.Ready,
    20_000
  );

  q.textChannel = interaction.channel;

  return q;
}


async function searchSong(query) {
  if (!query || typeof query !== 'string') {
    throw new Error('Judul lagu atau URL tidak valid.');
  }

  query = query.trim();

  let results;

  if (/^https?:\/\//i.test(query)) {
    const info = await play.video_basic_info(query);

    return {
      title: info.video_details.title,
      url: info.video_details.url,
      duration: info.video_details.durationRaw || 'Unknown',
      thumbnail: info.video_details.thumbnails?.[0]?.url || null
    };
  }

  results = await play.search(query, {
    limit: 1,
    source: {
      youtube: 'video'
    }
  });

  if (!results || !results.length) {
    throw new Error('Lagu tidak ditemukan.');
  }

  const song = results[0];

  if (!song.url || !/^https?:\/\//i.test(song.url)) {
    throw new Error('URL lagu dari hasil pencarian tidak valid.');
  }

  return {
    title: song.title,
    url: song.url,
    duration: song.durationRaw || 'Unknown',
    thumbnail: song.thumbnails?.[0]?.url || null
  };
}


async function addSong(interaction, query) {
  const q = await connect(interaction);
  const song = await searchSong(query);

  q.songs.push(song);

  if (!q.playing) {
    await playNext(interaction.guildId);
  }

  return {
    song,
    position: q.songs.length
  };
}

async function playNext(guildId) {
  const q = queues.get(guildId);

  if (!q || !q.songs.length) {
    if (q) {
      q.playing = false;
      q.current = null;
    }
    return;
  }

  const song = q.songs.shift();

  try {
    console.log('[STREAM URL]', song.url);

    const [{ Quality }, yt] = await Promise.all([
      ytdlPromise,
      ytClientPromise
    ]);

    const audio = yt.download(song.url, {
      quality: Quality.HighestAudio,
      filter: {
        hasAudio: true,
        hasVideo: false
      }
    });

    const resource = createAudioResource(audio, {
      inlineVolume: true
    });

    resource.volume.setVolume(q.volume / 100);

    q.current = song;
    q.playing = true;

    q.player.play(resource);

    console.log('[PLAYING]', song.title);

  } catch (error) {
    console.error('[STREAM ERROR]', error);
    q.current = null;
    q.playing = false;

    if (q.songs.length > 0) {
      return playNext(guildId);
    }
  }
}

function skip(guildId) {
  const q = queues.get(guildId);
  if (!q) return false;

  q.loop = 'off';
  return q.player.stop();
}

function stop(guildId) {
  const q = queues.get(guildId);
  if (!q) return false;

  q.songs = [];
  q.loop = 'off';
  q.current = null;
  q.playing = false;

  q.player.stop();

  if (q.connection) {
    q.connection.destroy();
    q.connection = null;
  }

  return true;
}

function pause(guildId) {
  const q = queues.get(guildId);
  return q ? q.player.pause() : false;
}

function resume(guildId) {
  const q = queues.get(guildId);
  return q ? q.player.unpause() : false;
}

function shuffle(guildId) {
  const q = queues.get(guildId);
  if (!q) return false;

  for (let i = q.songs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [q.songs[i], q.songs[j]] =
      [q.songs[j], q.songs[i]];
  }

  return true;
}

function setLoop(guildId, mode) {
  const q = getQueue(guildId);
  q.loop = mode;
  return q.loop;
}

function setVolume(guildId, volume) {
  const q = getQueue(guildId);
  q.volume = volume;
  return volume;
}

function getStatus(guildId) {
  return queues.get(guildId) || null;
}

module.exports = {
  getQueue,
  addSong,
  skip,
  stop,
  pause,
  resume,
  shuffle,
  setLoop,
  setVolume,
  getStatus
};

