const Database = require('better-sqlite3');
const path = require('path');
const os = require('os');
const fs = require('fs');

// Get the app name from package.json
const packageJson = require('../package.json');
const appName = packageJson.name || 'Modern POS System';

// Determine userData path based on platform
let userDataPath;
if (process.platform === 'win32') {
  userDataPath = path.join(os.homedir(), 'AppData', 'Roaming', appName);
} else if (process.platform === 'darwin') {
  userDataPath = path.join(os.homedir(), 'Library', 'Application Support', appName);
} else {
  userDataPath = path.join(os.homedir(), '.config', appName);
}

const dbDir = path.join(userDataPath, 'data');
const dbPath = path.join(dbDir, 'pos.db');

console.log('App database path:', dbPath);

// Check if database exists
if (!fs.existsSync(dbPath)) {
  console.log('Database does not exist at:', dbPath);
  console.log('Available directories in userData:', fs.readdirSync(userDataPath));
  process.exit(1);
}

try {
  const db = new Database(dbPath);

  // --- SKU MIGRATION START ---
  // Add SKU column to products table if it does not exist
  const productColumns = db.prepare("PRAGMA table_info(products)").all();
  const hasSKU = productColumns.some(col => col.name === 'sku');
  if (!hasSKU) {
    console.log('Adding sku column to products table...');
    db.prepare("ALTER TABLE products ADD COLUMN sku TEXT UNIQUE").run();
    console.log('sku column added successfully.');
  } else {
    console.log('sku column already exists in products table.');
  }
  // --- SKU MIGRATION END ---

  // Loyalty rewards migration (existing code)
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='loyalty_rewards'").get();
  if (!tables) {
    console.log('Creating loyalty_rewards table...');
    db.exec(`
      CREATE TABLE loyalty_rewards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL,
        points INTEGER NOT NULL,
        reward TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers (id)
      );
    `);
    console.log('loyalty_rewards table created.');
  }
  const columns = db.prepare("PRAGMA table_info(loyalty_rewards)").all();
  const hasPointsRequired = columns.some(col => col.name === 'points_required');
  if (!hasPointsRequired) {
    console.log('Adding points_required column to loyalty_rewards table...');
    db.prepare("ALTER TABLE loyalty_rewards ADD COLUMN points_required INTEGER DEFAULT 0").run();
    console.log('points_required column added successfully.');
  } else {
    console.log('points_required column already exists.');
  }
  const finalColumns = db.prepare("PRAGMA table_info(loyalty_rewards)").all();
  console.log('Final loyalty_rewards table structure:');
  finalColumns.forEach(column => {
    console.log(`- ${column.name}: ${column.type} ${column.dflt_value ? '(default: ' + column.dflt_value + ')' : ''}`);
  });
  db.close();
  console.log('Migration completed successfully.');

} catch (error) {
  console.error('Migration error:', error.message);
  process.exit(1);
}
