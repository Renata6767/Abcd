
const play = require('play-dl');

const URL = 'https://www.youtube.com/watch?v=60ItHLz5WEA';

(async () => {
  try {
    console.log('=== KIRANA STREAM TEST ===');

    const info = await play.video_basic_info(URL);

    console.log('TITLE:', info.video_details.title);
    console.log('INFO: OK');

    console.log('\nMencoba mengambil audio stream...');

    const result = await play.stream(URL);

    console.log('STREAM TYPE:', result.type);
    console.log('STREAM CLASS:', result.stream.constructor.name);

    result.stream.once('data', (chunk) => {
      console.log('AUDIO STREAM: SUCCESS');
      console.log('FIRST CHUNK:', chunk.length, 'bytes');
      result.stream.destroy();
    });

    result.stream.once('error', (error) => {
      console.error('STREAM ERROR:', error.message);
    });

  } catch (error) {
    console.error('KIRANA ERROR:', error.message);
    console.error(error.stack);
  }
})();

