const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '../../streak.json');

function loadDB() {
    if (!fs.existsSync(dbPath)) {
        fs.writeFileSync(dbPath, '{}');
    }

    return JSON.parse(fs.readFileSync(dbPath, 'utf8'));
}

function saveDB(data) {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

function getToday() {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(new Date());
}

function getYesterday() {
    const date = new Date(getToday() + 'T00:00:00Z');
    date.setUTCDate(date.getUTCDate() - 1);
    return date.toISOString().slice(0, 10);
}

function updateStreak(userId) {
    const db = loadDB();
    const today = getToday();

    if (!db[userId]) {
        db[userId] = {
            streak: 0,
            best: 0,
            lastDate: null
        };
    }

    const user = db[userId];

    if (user.lastDate === today) {
        return {
            increased: false,
            streak: user.streak,
            best: user.best
        };
    }

    if (user.lastDate === getYesterday()) {
        user.streak++;
    } else {
        user.streak = 1;
    }

    user.best = Math.max(user.best, user.streak);
    user.lastDate = today;

    saveDB(db);

    return {
        increased: true,
        streak: user.streak,
        best: user.best
    };
}

module.exports = { updateStreak };
