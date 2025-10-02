// Migration: Add voided_at column to voided_sales table if it does not exist
const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '../data/app.db');
const db = new Database(dbPath);

// Check if column exists
const pragma = db.prepare("PRAGMA table_info(voided_sales)").all();
const hasVoidedAt = pragma.some(col => col.name === 'voided_at');


if (!hasVoidedAt) {
  db.prepare("ALTER TABLE voided_sales ADD COLUMN voided_at DATETIME DEFAULT CURRENT_TIMESTAMP").run();
  console.log("Added 'voided_at' column to voided_sales table.");
} else {
  console.log("'voided_at' column already exists in voided_sales table.");
}

db.close();
