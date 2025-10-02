const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'pos.db');
const db = new Database(dbPath);

try {
  console.log('Products table schema:');
  const columns = db.prepare("PRAGMA table_info(products)").all();
  console.log(columns);

  console.log('\nVendors table schema:');
  const vendorColumns = db.prepare("PRAGMA table_info(vendors)").all();
  console.log(vendorColumns);

  console.log('\nChecking if vendor_id column exists in products:');
  const hasVendorId = columns.some(col => col.name === 'vendor_id');
  console.log('vendor_id exists:', hasVendorId);

  if (!hasVendorId) {
    console.log('Adding vendor_id column...');
    db.prepare('ALTER TABLE products ADD COLUMN vendor_id INTEGER REFERENCES vendors(id)').run();
    console.log('vendor_id column added successfully');
  }

} catch (error) {
  console.error('Error:', error);
} finally {
  db.close();
}
