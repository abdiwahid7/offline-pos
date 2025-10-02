const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'data/pos.db');

try {
  const db = new Database(dbPath);

  // Check users table
  const users = db.prepare('SELECT id, username, role FROM users').all();

  console.log('Users in database:');
  users.forEach(user => {
    console.log(`ID: ${user.id}, Username: ${user.username}, Role: ${user.role}`);
  });

  db.close();
} catch (error) {
  console.error('Error:', error.message);
}
