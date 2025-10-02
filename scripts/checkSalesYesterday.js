const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'pos.db');
const db = new Database(dbPath);

try {
  const count = db.prepare("SELECT COUNT(*) as count FROM sales WHERE DATE(created_at) = DATE('now', '-1 day')").get();
  console.log('Sales count yesterday:', count.count);
} catch (error) {
  console.error('Error querying sales count:', error);
} finally {
  db.close();
}
