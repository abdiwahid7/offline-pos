const Database = require('better-sqlite3');
const db = new Database('./data/pos.db');

try {
  db.prepare("ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'active'").run();
  console.log("Added 'status' column to users table.");
} catch (e) {
  if (e.message.includes('duplicate column name')) {
    console.log("'status' column already exists.");
  } else {
    throw e;
  }
}
db.close();
