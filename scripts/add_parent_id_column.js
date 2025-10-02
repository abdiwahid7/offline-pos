// Run this script with: node scripts/add_parent_id_column.js
const Database = require('better-sqlite3');
const db = new Database('data/pos.db');

try {
  // Check if the column already exists
  const pragma = db.prepare("PRAGMA table_info(categories)").all();
  const hasColumn = pragma.some(col => col.name === 'parent_id');
  if (!hasColumn) {
    db.prepare("ALTER TABLE categories ADD COLUMN parent_id INTEGER;").run();
    console.log('Column parent_id added successfully to categories table.');
  } else {
    console.log('Column parent_id already exists in categories table.');
  }
} catch (err) {
  console.error('Error updating categories table:', err.message);
  process.exit(1);
}

db.close();
