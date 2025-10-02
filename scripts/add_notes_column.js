// Run this script with: node scripts/add_notes_column.js
const Database = require('better-sqlite3');
const db = new Database('data/pos.sqbpro');

try {
  const columns = db.prepare("PRAGMA table_info(suppliers)").all();
  const hasNotes = columns.some(col => col.name === 'notes');
  if (!hasNotes) {
    db.prepare('ALTER TABLE suppliers ADD COLUMN notes TEXT').run();
    console.log('Added notes column to suppliers table.');
  } else {
    console.log('Notes column already exists.');
  }
} catch (e) {
  console.error('Migration error (notes):', e);
}

db.close();
