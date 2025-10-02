// Run this script with: node scripts/add_reference_number_column.js
const Database = require('better-sqlite3');
const db = new Database('data/pos.db');

// Replace 'cp' with the actual table name if needed
const tableName = 'customer_payments';

try {
  // Check if the column already exists
  const pragma = db.prepare(`PRAGMA table_info(${tableName})`).all();
  const hasColumn = pragma.some(col => col.name === 'reference_number');
  if (!hasColumn) {
    db.prepare(`ALTER TABLE ${tableName} ADD COLUMN reference_number TEXT;`).run();
    console.log('Column reference_number added successfully to', tableName);
  } else {
    console.log('Column reference_number already exists in', tableName);
  }
} catch (err) {
  console.error('Error updating', tableName, ':', err.message);
  process.exit(1);
}

db.close();
