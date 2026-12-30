
import { Ytdl, Quality } from '@distube/ytdl-core';

const URL = 'https://www.youtube.com/watch?v=60ItHLz5WEA';

async function main() {
  const yt = new Ytdl();

  try {
    console.log('=== KIRANA YTDL TEST ===');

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

    let received = false;

    audio.on('data', (chunk) => {
      if (!received) {
        received = true;

        console.log('AUDIO STREAM: SUCCESS');
        console.log('CHUNK:', chunk.length, 'bytes');

        audio.destroy();
      }
    });

    audio.on('end', () => {
      console.log('STREAM ENDED');
    });

    audio.on('error', (error) => {
      console.error('STREAM ERROR:', error.message);
    });

  } catch (error) {
    console.error('KIRANA ERROR:', error.message);
  }
}

main();

