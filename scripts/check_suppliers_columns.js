// Run this script with: node scripts/check_suppliers_columns.js
const Database = require('better-sqlite3');
const db = new Database('data/pos.db');
const pragma = db.prepare("PRAGMA table_info(suppliers)").all();
console.log('Suppliers table columns:', pragma.map(col => col.name));
db.close();
