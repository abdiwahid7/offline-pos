const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcrypt');

const dbPath = path.join(__dirname, '../data/pos.db');

try {
  const db = new Database(dbPath);

  // Check if users table exists
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='users'").all();

  if (tables.length === 0) {
    console.log('Users table does not exist. Creating it...');

    // Create users table
    db.exec(`
      CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
  }

  // Check if default admin user exists
  const existingAdmin = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');

  if (!existingAdmin) {
    console.log('Creating default admin user...');

    // Hash the password
    const hashedPassword = bcrypt.hashSync('admin123', 10);

    // Insert default admin user
    const insert = db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)');
    const result = insert.run('admin', hashedPassword, 'admin');

    console.log('Default admin user created with ID:', result.lastInsertRowid);
    console.log('Username: admin');
    console.log('Password: admin123');
  } else {
    console.log('Default admin user already exists.');
  }

  db.close();
  console.log('Script completed successfully.');
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
