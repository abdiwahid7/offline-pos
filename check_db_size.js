const Database = require('better-sqlite3');
const db = new Database('data/pos.db');

const tables = ['customers', 'products', 'sales', 'sale_items', 'suppliers', 'purchases', 'users', 'categories'];

console.log('Database Record Counts:');
tables.forEach(table => {
  try {
    const count = db.prepare(`SELECT COUNT(*) as count FROM ${table}`).get().count;
    console.log(`${table}: ${count} records`);
  } catch(e) {
    console.log(`${table}: table not found or error`);
  }
});

db.close();
