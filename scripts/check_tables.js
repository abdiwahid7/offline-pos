const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '../data/pos.db');

try {
  const db = new Database(dbPath);
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  console.log('Tables in database:');
  tables.forEach(table => console.log('- ' + table.name));
  db.close();
} catch (error) {
  console.error('Error:', error.message);
}
