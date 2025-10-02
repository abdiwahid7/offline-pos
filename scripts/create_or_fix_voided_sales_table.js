// Migration: Create voided_sales table if it does not exist, then add voided_at column if missing
const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '../data/app.db');
const db = new Database(dbPath);

// Check if voided_sales table exists
const tableExists = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='voided_sales'").get();

if (!tableExists) {
  db.prepare(`CREATE TABLE voided_sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER,
    reason TEXT,
    voided_by INTEGER,
    voided_at TEXT
  )`).run();
  console.log('Created voided_sales table with voided_at column.');
} else {
  // Check if voided_at column exists
  const pragma = db.prepare("PRAGMA table_info(voided_sales)").all();
  const hasVoidedAt = pragma.some(col => col.name === 'voided_at');
  if (!hasVoidedAt) {
    db.prepare('ALTER TABLE voided_sales ADD COLUMN voided_at TEXT').run();
    console.log('Added voided_at column to voided_sales table.');
  } else {
    console.log('voided_sales table and voided_at column already exist.');
  }
}
db.close();
