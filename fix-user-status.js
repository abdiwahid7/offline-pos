const Database = require('better-sqlite3');
const db = new Database('./data/pos.db');

const result = db.prepare("UPDATE users SET status = 'active' WHERE status IS NULL OR status = ''").run();
console.log(`Updated ${result.changes} users to status 'active'.`);
db.close();
