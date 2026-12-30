const play = require('play-dl');

(async () => {
  try {
    const result = await play.stream(
      'https://www.youtube.com/watch?v=60ItHLz5WEA'
    );

    console.log('STREAM OK');
    console.log('TYPE:', result.type);
    console.log('HAS STREAM:', Boolean(result.stream));

    result.stream.destroy();
  } catch (error) {
    console.error('STREAM FAIL:', error);
  }
})();
