// Script to create the categories table with parent_id column
// Run with: node scripts/create_categories_table.js

const Database = require('better-sqlite3');
const db = new Database('data/pos.db'); // Change path if needed

try {
  db.prepare(`CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    parent_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`).run();
  console.log('categories table created or already exists.');
} catch (err) {
  console.error('Error creating categories table:', err.message);
  process.exit(1);
}

db.close();
