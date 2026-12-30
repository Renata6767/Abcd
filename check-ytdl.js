
const { Ytdl, Quality } =
  await import('@distube/ytdl-core');

const URL =
  'https://www.youtube.com/watch?v=60ItHLz5WEA';

async function main() {
  try {
    console.log('=== KIRANA YTDL TEST ===');

    const yt = new Ytdl();

    const info = await yt.getInfo(URL);

    console.log('TITLE:', info.videoDetails.title);
    console.log('INFO: SUCCESS');

    console.log('Getting audio stream...');

    const audio = yt.download(info, {
      quality: Quality.HighestAudio,
      filter: {
        hasAudio: true,
        hasVideo: false
      }
    });

    audio.once('data', (chunk) => {
      console.log('AUDIO STREAM: SUCCESS');
      console.log('CHUNK:', chunk.length, 'bytes');

      audio.destroy();
    });

    audio.once('error', (error) => {
      console.error('STREAM ERROR:', error.message);
    });

  } catch (error) {
    console.error('KIRANA ERROR:', error.message);
  }
}

main();

