const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(
  __dirname,
  '../data/kirana.sqlite'
);

let db;

async function initDatabase() {
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const file = fs.readFileSync(DB_PATH);
    db = new SQL.Database(file);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS playlists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id TEXT NOT NULL,
      name TEXT NOT NULL,
      tracks TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(guild_id, name)
    )
  `);

  saveDatabase();

  console.log('[DATABASE] SQLite connected');
}

function saveDatabase() {
  // Buat folder data jika belum tersedia
  fs.mkdirSync(path.dirname(DB_PATH), {
    recursive: true
  });

  const data = db.export();

  fs.writeFileSync(
    DB_PATH,
    Buffer.from(data)
  );
}

function savePlaylist(guildId, name, tracks) {
  db.run(
    `INSERT OR REPLACE INTO playlists
     (guild_id, name, tracks)
     VALUES (?, ?, ?)`,
    [guildId, name, JSON.stringify(tracks)]
  );

  saveDatabase();
}

function getPlaylist(guildId, name) {
  const result = db.exec(
    `SELECT tracks FROM playlists
     WHERE guild_id = '${guildId.replace(/'/g, "''")}'
     AND name = '${name.replace(/'/g, "''")}'`
  );

  if (!result.length || !result[0].values.length) {
    return null;
  }

  return JSON.parse(result[0].values[0][0]);
}

function deletePlaylist(guildId, name) {
  const stmt = db.prepare(
    'DELETE FROM playlists WHERE guild_id = ? AND name = ?'
  );

  stmt.bind([guildId, name]);
  stmt.step();
  stmt.free();

  saveDatabase();
}

module.exports = {
  initDatabase,
  savePlaylist,
  getPlaylist,
  deletePlaylist
};

