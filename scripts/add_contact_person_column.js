// Run this script with: node scripts/add_contact_person_column.js

const path = require('path');
const Database = require('better-sqlite3');
const dbPath = path.resolve('data/pos.sqbpro');
console.log('Using database file:', dbPath);
const db = new Database(dbPath);

try {
  // Check if the column already exists
  const pragma = db.prepare("PRAGMA table_info(suppliers)").all();
  const hasColumn = pragma.some(col => col.name === 'contact_person');
  if (!hasColumn) {
    db.prepare("ALTER TABLE suppliers ADD COLUMN contact_person TEXT;").run();
    console.log('Column contact_person added successfully.');
  } else {
    console.log('Column contact_person already exists.');
  }
} catch (err) {
  console.error('Error updating suppliers table:', err.message);
  process.exit(1);
}

db.close();
