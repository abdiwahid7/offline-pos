// --- MIGRATIONS: Ensure all required columns exist for robust reporting ---
// (Moved into initializeDatabase below to ensure db is initialized first)
// --- Robust error logging for development and production ---
process.on('uncaughtException', (err) => {
  console.error('[FATAL] Uncaught Exception:', err);
});
process.on('unhandledRejection', (reason, promise) => {
  console.error('[FATAL] Unhandled Rejection:', reason);
});

// --- All requires at the top for proper initialization ---
const { app, BrowserWindow, Menu, ipcMain, dialog, session } = require('electron');

// --- Global error handler for renderer process errors ---
app.on('web-contents-created', (event, contents) => {
  contents.on('render-process-gone', (event, details) => {
    console.error('[RENDERER CRASHED]', details);
  });
  contents.on('unresponsive', () => {
    console.error('[RENDERER UNRESPONSIVE]');
  });
  contents.on('preload-error', (event, preloadPath, error) => {
    console.error('[PRELOAD ERROR]', preloadPath, error);
  });
  contents.on('console-message', (event, level, message, line, sourceId) => {
    console.log(`[RENDERER CONSOLE] ${message} (at ${sourceId}:${line})`);
  });
});
// --- Robust error logging for development and production ---
process.on('uncaughtException', (err) => {
  console.error('[FATAL] Uncaught Exception:', err);
});
process.on('unhandledRejection', (reason, promise) => {
  console.error('[FATAL] Unhandled Rejection:', reason);
});

console.log('[BOOT] Starting Electron main process...');
console.log('[BOOT] NODE_ENV:', process.env.NODE_ENV);
console.log('[BOOT] Platform:', process.platform);
console.log('[BOOT] Electron version:', process.versions.electron);
console.log('[BOOT] Loading .env...');
// Listen for app close to clear session
app.on('before-quit', () => {
  // Send a message to renderer to clear localStorage/session
  BrowserWindow.getAllWindows().forEach(win => {
    win.webContents.send('force-logout');
  });
});
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const nodemailer = require('nodemailer');
const { v4: uuidv4 } = require('uuid');
const jsPDF = require('jspdf').jsPDF;
let printReceipt;
(async () => {
  try {
    const printerModule = await import('./escpos-printer.js');
    printReceipt = printerModule.printReceipt;
    console.log('[BOOT] escpos-printer.js loaded');
  } catch (e) {
    console.error('[BOOT] Failed to load escpos-printer.js:', e);
  }
})();

// IPC handler for sending invoice email (real Gmail implementation)
ipcMain.handle('send-invoice-email', async (event, { invoiceId, to, subject, body, attachment }) => {
  try {
    // Read Gmail credentials from environment variables
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;
    if (!user || !pass) {
      throw new Error('Gmail credentials not set in environment variables (EMAIL_USER, EMAIL_PASS).');
    }
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });
    const mailOptions = {
      from: user,
      to,
      subject,
      html: body,
      attachments: attachment
        ? [
            {
              filename: attachment.filename || 'invoice.pdf',
              content: Buffer.from(attachment.content, 'base64'),
              contentType: attachment.contentType || 'application/pdf',
            }
          ]
        : [],
    };
    const info = await transporter.sendMail(mailOptions);
    return { success: true, message: 'Email sent', info };
  } catch (error) {
    console.error('Error sending invoice email:', error);
    return { success: false, message: error.message };
  }
});
  // IPC handler to insert a test customer with a non-zero balance (for dashboard testing/demo)
  // Disabled in production for security and data integrity
  if (process.env.NODE_ENV === 'development') {
    ipcMain.handle('insert-test-customer-with-balance', async () => {
      try {
        // Insert a test customer only if no customer with non-zero balance exists
        const existing = db.prepare('SELECT * FROM customers WHERE balance != 0').get();
        if (!existing) {
          db.prepare(`INSERT INTO customers (name, phone, email, address, balance, created_at) VALUES (?, ?, ?, ?, ?, ?)`)
            .run(
              'Test Customer',
              '1234567890',
              'test@example.com',
              '123 Test St',
              150.75,
              new Date().toISOString()
            );
          return { success: true, message: 'Test customer inserted.' };
        } else {
          return { success: false, message: 'A customer with non-zero balance already exists.' };
        }
      } catch (error) {
        console.error('Error inserting test customer:', error);
        return { success: false, message: 'Error inserting test customer.' };
      }
    });
  }

// ...existing code...
// IPC handler to fetch list of goods receipts with items and supplier info
ipcMain.handle('goods-receipts-list', async () => {
  try {
    // Fetch all receipts with supplier name
    const receipts = db.prepare(`
      SELECT gr.*, s.name as supplier_name
      FROM goods_receipts gr
      LEFT JOIN suppliers s ON gr.supplier_id = s.id
      ORDER BY gr.date DESC, gr.id DESC
    `).all();
    // For each receipt, fetch its items
    const itemsStmt = db.prepare(`
      SELECT gri.*, p.name as product_name, p.barcode
      FROM goods_receipt_items gri
      LEFT JOIN products p ON gri.product_id = p.id
      WHERE gri.receipt_id = ?
    `);
    for (const receipt of receipts) {
      receipt.items = itemsStmt.all(receipt.id);
    }
    return receipts;
  } catch (error) {
    console.error('Error fetching goods receipts:', error);
    return [];
  }
});

// IPC handler for creating goods returns with auto-generated reference_number
ipcMain.handle('create-goods-return', async (event, returnData) => {
  try {
    const { supplier_id, date, items, notes } = returnData;

    // Validate supplier exists
    const supplier = db.prepare('SELECT id FROM suppliers WHERE id = ?').get(supplier_id);
    if (!supplier) {
      throw new Error('Supplier not found');
    }

    // Generate unique reference number
    const referenceNumber = generateReference('RET');

    // Calculate total amount
    let totalAmount = 0;
    for (const item of items) {
      const product = db.prepare('SELECT buying_price FROM products WHERE id = ?').get(item.product_id);
      if (!product) {
        throw new Error(`Product with id ${item.product_id} not found`);
      }
      totalAmount += (product.buying_price || 0) * item.quantity_returned;
    }

    // Insert goods return
    const insertReturn = db.prepare(`
      INSERT INTO goods_returns (supplier_id, date, total_amount, status, reference_number, notes, created_at)
      VALUES (?, ?, ?, 'returned', ?, ?, datetime('now'))
    `);
    const returnResult = insertReturn.run(supplier_id, date, totalAmount, referenceNumber, notes || null);
    const returnId = returnResult.lastInsertRowid;

    // Insert return items and update stock
    const insertReturnItem = db.prepare(`
      INSERT INTO goods_return_items (return_id, product_id, quantity_returned, unit_cost, total_cost, reason)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const updateStock = db.prepare('UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?');
    const insertStockMovement = db.prepare(`
      INSERT INTO stock_movements (product_id, movement_type, quantity, reference_type, reference_id, notes, created_at)
      VALUES (?, 'in', ?, 'return', ?, ?, datetime('now'))
    `);

    for (const item of items) {
      const product = db.prepare('SELECT buying_price FROM products WHERE id = ?').get(item.product_id);
      const unitCost = product.buying_price || 0;
      const totalCost = unitCost * item.quantity_returned;

      insertReturnItem.run(returnId, item.product_id, item.quantity_returned, unitCost, totalCost, item.reason || null);
      updateStock.run(item.quantity_returned, item.product_id);
      insertStockMovement.run(item.product_id, item.quantity_returned, returnId, `Return: ${referenceNumber}`);
    }

    // Update supplier balance (credit the supplier for the return)
    db.prepare('UPDATE suppliers SET balance = balance + ? WHERE id = ?').run(totalAmount, supplier_id);

    return { success: true, returnId, referenceNumber };
  } catch (error) {
    console.error('Create goods return error:', error);
    return { success: false, message: error.message };
  }
});

// HS Codes CRUD IPC handlers
ipcMain.handle('hs-codes-list', async () => {
  try {
    return db.prepare('SELECT * FROM hs_codes ORDER BY code').all();
  } catch (error) {
    console.error('Error fetching hs_codes:', error);
    return [];
  }
});

ipcMain.handle('hs-codes-add', async (event, hsCode) => {
  try {
    const result = db.prepare('INSERT INTO hs_codes (code, description) VALUES (?, ?)').run(hsCode.code, hsCode.description);
    return { success: true, id: result.lastInsertRowid };
  } catch (error) {
    console.error('Error adding hs_code:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('hs-codes-edit', async (event, hsCode) => {
  try {
    db.prepare('UPDATE hs_codes SET code = ?, description = ? WHERE id = ?').run(hsCode.code, hsCode.description, hsCode.id);
    return { success: true };
  } catch (error) {
    console.error('Error editing hs_code:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('hs-codes-delete', async (event, id) => {
  try {
    db.prepare('DELETE FROM hs_codes WHERE id = ?').run(id);
    return { success: true };
  } catch (error) {
    console.error('Error deleting hs_code:', error);
    return { success: false, error: error.message };
  }
});
const isDev = process.env.NODE_ENV === 'development';

// __filename and __dirname are available in CommonJS by default
dotenv.config({ path: path.join(__dirname, '../.env') });

// IPC handler for direct POS receipt printing
ipcMain.handle('print-pos-receipt', async (event, receiptData) => {
  try {
    await printReceipt(receiptData);
    return { success: true };
  } catch (error) {
    console.error('ESC/POS print error:', error);
    return { success: false, message: error.message };
  }
});

ipcMain.handle('units-list', async () => {
  try {
    const units = db.prepare('SELECT * FROM units ORDER BY name').all();
    return { success: true, units };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('units-add', async (event, unit) => {
  try {
    const stmt = db.prepare('INSERT INTO units (name, abbreviation, type) VALUES (?, ?, ?)');
    const info = stmt.run(unit.name, unit.abbreviation, unit.type);
    return { success: true, id: info.lastInsertRowid };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('units-edit', async (event, unit) => {
  try {
    db.prepare('UPDATE units SET name = ?, abbreviation = ?, type = ? WHERE id = ?')
      .run(unit.name, unit.abbreviation, unit.type, unit.id);
    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('units-delete', async (event, id) => {
  try {
    db.prepare('DELETE FROM units WHERE id = ?').run(id);
    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
});




let mainWindow;
let db;


// Initialize SQLite database

function initializeDatabase() {
  // Use Electron's userData path for database storage (always writable)
  const userDataPath = app.getPath('userData');
  const dbDir = path.join(userDataPath, 'data');
  const dbPath = path.join(dbDir, 'pos.db');
  // Create data directory if it doesn't exist
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // --- MIGRATIONS: Ensure all required columns exist for robust reporting ---
  try {
    // customer_adjustments: type
    let columns = db.prepare("PRAGMA table_info(customer_adjustments)").all();
    if (!columns.some(col => col.name === 'type')) {
      db.prepare("ALTER TABLE customer_adjustments ADD COLUMN type TEXT").run();
      console.log("Added 'type' column to customer_adjustments table.");
    }
    // purchases: supplier_id, total_amount, created_at
    columns = db.prepare("PRAGMA table_info(purchases)").all();
    if (!columns.some(col => col.name === 'supplier_id')) {
      db.prepare("ALTER TABLE purchases ADD COLUMN supplier_id INTEGER").run();
      console.log("Added 'supplier_id' column to purchases table.");
    }
    if (!columns.some(col => col.name === 'total_amount')) {
      db.prepare("ALTER TABLE purchases ADD COLUMN total_amount REAL").run();
      console.log("Added 'total_amount' column to purchases table.");
    }
    if (!columns.some(col => col.name === 'created_at')) {
      db.prepare("ALTER TABLE purchases ADD COLUMN created_at DATETIME").run();
      console.log("Added 'created_at' column to purchases table.");
    }
  } catch (e) {
    console.error('Migration error (customer_adjustments/purchases):', e);
  }
  // Migration: Add 'type' column to customer_adjustments if it does not exist
  try {
    const columns = db.prepare("PRAGMA table_info(customer_adjustments)").all();
    const hasType = columns.some(col => col.name === 'type');
    if (!hasType) {
      db.prepare("ALTER TABLE customer_adjustments ADD COLUMN type TEXT").run();
      console.log("Added 'type' column to customer_adjustments table.");
    }
  } catch (e) {
    console.error("Migration error (customer_adjustments.type):", e);
  }

  // Create tables first
  createTables();
  // City column migration is handled in createTables
  // Ensure 'quantity' column exists in relevant tables
  ensureQuantityColumn();
  // Create missing tables
  try {
    // Create items table (alias for products)
    db.exec(`
      CREATE TABLE IF NOT EXISTS items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        price REAL NOT NULL,
        stock INTEGER DEFAULT 0,
        sku TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS vendors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        contact_person TEXT,
        phone TEXT,
        email TEXT,
        address TEXT,
        balance REAL DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS deleted_sales (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        original_sale_id INTEGER,
        invoice_number TEXT,
        customer_id INTEGER,
        total_amount REAL,
        deleted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        reason TEXT,
        FOREIGN KEY (customer_id) REFERENCES customers (id)
      );
      CREATE TABLE IF NOT EXISTS items_taken_out (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        reason TEXT,
        taken_by TEXT,
        taken_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products (id)
      );
      CREATE TABLE IF NOT EXISTS items_transformed (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        original_product_id INTEGER NOT NULL,
        new_product_id INTEGER NOT NULL,
        quantity_used INTEGER NOT NULL,
        quantity_produced INTEGER NOT NULL,
        transformed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (original_product_id) REFERENCES products (id),
        FOREIGN KEY (new_product_id) REFERENCES products (id)
      );
      CREATE TABLE IF NOT EXISTS voided_sales (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sale_id INTEGER,
        original_sale_id INTEGER,
        invoice_number TEXT,
        customer_id INTEGER,
        total_amount REAL,
        quantity INTEGER DEFAULT 0,
        voided_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        reason TEXT,
        FOREIGN KEY (customer_id) REFERENCES customers (id),
        FOREIGN KEY (sale_id) REFERENCES sales (id)
      );
    `);
    console.log('Ensured items, vendors, deleted_sales, items_taken_out, items_transformed, and voided_sales tables exist.');
  } catch (e) {
    console.error('Error creating missing tables:', e);
  }

  // Run migrations after tables are created
  // Migration: Add columns to suppliers if not exists
  try {
    const columns = db.prepare("PRAGMA table_info(suppliers)").all();
    const migrations = [
      { name: 'contact_person', sql: "ALTER TABLE suppliers ADD COLUMN contact_person TEXT" },
      { name: 'phone', sql: "ALTER TABLE suppliers ADD COLUMN phone TEXT" },
      { name: 'email', sql: "ALTER TABLE suppliers ADD COLUMN email TEXT" },
      { name: 'address', sql: "ALTER TABLE suppliers ADD COLUMN address TEXT" },
      { name: 'balance', sql: "ALTER TABLE suppliers ADD COLUMN balance REAL DEFAULT 0" },
      { name: 'created_at', sql: "ALTER TABLE suppliers ADD COLUMN created_at DATETIME DEFAULT CURRENT_TIMESTAMP" }
    ];
    for (const m of migrations) {
      if (!columns.some(col => col.name === m.name)) {
        db.prepare(m.sql).run();
        console.log(`Added ${m.name} column to suppliers table.`);
      }
    }
  } catch (e) {
    console.error('Migration error for suppliers:', e);
  }
  // Migration: Create loyalty_transactions table if not exists
  try {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='loyalty_transactions'").all();
    if (tables.length === 0) {
      db.prepare(`
        CREATE TABLE loyalty_transactions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          customer_id INTEGER NOT NULL,
          points INTEGER NOT NULL,
          type TEXT NOT NULL CHECK (type IN ('add', 'remove', 'earned', 'redeemed')),
          reason TEXT,
          notes TEXT,
          transaction_date DATETIME DEFAULT CURRENT_TIMESTAMP,
          created_by INTEGER,
          FOREIGN KEY (customer_id) REFERENCES customers (id),
          FOREIGN KEY (created_by) REFERENCES users (id)
        )
      `).run();
      console.log('Created loyalty_transactions table.');
    }
  } catch (e) {
    console.error('Migration error for loyalty_transactions:', e);
  }

  // Migration: Add payment_method column to supplier_payments if it does not exist
  try {
    const columns = db.prepare("PRAGMA table_info(supplier_payments)").all();
    const hasPaymentMethod = columns.some(col => col.name === 'payment_method');
    if (!hasPaymentMethod) {
      db.prepare("ALTER TABLE supplier_payments ADD COLUMN payment_method TEXT").run();
      console.log('Added payment_method column to supplier_payments table.');
    }
  } catch (e) {
    console.error('Migration error (payment_method):', e);
  }
  // Migration: Add supplier_type column to supplier_payments if it does not exist
  try {
    const columns = db.prepare("PRAGMA table_info(supplier_payments)").all();
    const hasSupplierType = columns.some(col => col.name === 'supplier_type');
    if (!hasSupplierType) {
      db.prepare('ALTER TABLE supplier_payments ADD COLUMN supplier_type TEXT').run();
      console.log('Added supplier_type column to supplier_payments table.');
    }
  } catch (e) {
    console.error('Migration error (supplier_type):', e);
  }
  // Migration: Add notes column to suppliers if it does not exist
  try {
    const columns = db.prepare("PRAGMA table_info(suppliers)").all();
    const hasNotes = columns.some(col => col.name === 'notes');
    if (!hasNotes) {
      db.prepare('ALTER TABLE suppliers ADD COLUMN notes TEXT').run();
      console.log('Added notes column to suppliers table.');
    }
  } catch (e) {
    console.error('Migration error (notes):', e);
  }
  // --- One-time migration: Fix change_amount for existing sales ---
  try {
    const salesToFix = db.prepare('SELECT id, paid_amount, total_amount FROM sales WHERE change_amount IS NULL OR change_amount = 0').all();
    const updateChange = db.prepare('UPDATE sales SET change_amount = ? WHERE id = ?');
    for (const sale of salesToFix) {
      let change = 0;
      if (typeof sale.paid_amount === 'number' && typeof sale.total_amount === 'number' && sale.paid_amount > sale.total_amount) {
        change = parseFloat((sale.paid_amount - sale.total_amount).toFixed(2));
      }
      updateChange.run(change, sale.id);
    }
    if (salesToFix.length > 0) {
      console.log(`Updated change_amount for ${salesToFix.length} sales.`);
    }
  } catch (e) {
    console.error('Error running change_amount migration:', e);
  }

  // Insert sample data if tables are empty
  insertSampleData();
}

function createTables() {
  // Ensure there is a default supplier for orphaned products
  try {
    const defaultSupplier = db.prepare("SELECT id FROM suppliers WHERE name = 'Unknown Vendor'").get();
    let defaultSupplierId;
    if (!defaultSupplier) {
      const result = db.prepare("INSERT INTO suppliers (name) VALUES ('Unknown Vendor')").run();
      defaultSupplierId = result.lastInsertRowid;
    } else {
      defaultSupplierId = defaultSupplier.id;
    }
    // Set supplier_id for products where it is NULL or 0
    db.prepare("UPDATE products SET supplier_id = ? WHERE supplier_id IS NULL OR supplier_id = 0").run(defaultSupplierId);
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add reference_number column to customer_payments if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(customer_payments)").all();
    const hasReferenceNumber = columns.some(col => col.name === 'reference_number');
    if (!hasReferenceNumber) {
      db.prepare('ALTER TABLE customer_payments ADD COLUMN reference_number TEXT').run();
      console.log('Added reference_number column to customer_payments table.');
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add created_by column to purchases if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(purchases)").all();
    const hasCreatedBy = columns.some(col => col.name === 'created_by');
    if (!hasCreatedBy) {
      db.prepare('ALTER TABLE purchases ADD COLUMN created_by TEXT').run();
      console.log('Added created_by column to purchases table.');
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add quantity column to items_transformed if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(items_transformed)").all();
    const hasQuantity = columns.some(col => col.name === 'quantity');
    if (!hasQuantity) {
      db.prepare('ALTER TABLE items_transformed ADD COLUMN quantity INTEGER DEFAULT 0').run();
      console.log('Added quantity column to items_transformed table.');
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Create all main tables first to ensure they exist before running migrations
  try {
    db.prepare(`CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      email TEXT,
      phone TEXT,
      address TEXT,
      city TEXT
    )`).run();
    db.prepare(`CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      barcode TEXT UNIQUE,
      name TEXT NOT NULL,
      description TEXT,
      category_id INTEGER,
      supplier_id INTEGER,
      buying_price REAL DEFAULT 0,
      selling_price REAL NOT NULL,
      stock_quantity INTEGER DEFAULT 0,
      min_stock_level INTEGER DEFAULT 0,
      unit_id INTEGER,
      unit_of_measure TEXT DEFAULT 'pcs',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`).run();
    db.prepare(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'cashier',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`).run();
    db.prepare(`CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT UNIQUE NOT NULL,
      customer_id INTEGER,
      user_id INTEGER NOT NULL,
      total_amount REAL NOT NULL,
      paid_amount REAL NOT NULL,
      change_amount REAL DEFAULT 0,
      payment_method TEXT DEFAULT 'cash',
      status TEXT DEFAULT 'completed',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`).run();
    db.prepare(`CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`).run();
      // Add parent_id column to categories if not exists (migration)
      try {
        const columns = db.prepare("PRAGMA table_info(categories)").all();
        const hasParentId = columns.some(col => col.name === 'parent_id');
        if (!hasParentId) {
          db.prepare('ALTER TABLE categories ADD COLUMN parent_id INTEGER').run();
          console.log('Added parent_id column to categories table.');
        }
      } catch (e) {
        console.error('Migration error (parent_id):', e);
      }
    db.prepare(`CREATE TABLE IF NOT EXISTS purchase_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      purchase_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      total_price REAL NOT NULL
    )`).run();
    db.prepare(`CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      total_price REAL NOT NULL
    )`).run();
    db.prepare(`CREATE TABLE IF NOT EXISTS voided_sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT
    )`).run();
    db.prepare(`CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL
    )`).run();
    db.prepare(`CREATE TABLE IF NOT EXISTS purchases (
      id INTEGER PRIMARY KEY AUTOINCREMENT
    )`).run();
    db.prepare(`CREATE TABLE IF NOT EXISTS units (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      abbreviation TEXT NOT NULL,
      type TEXT NOT NULL
    )`).run();

    // Ensure customer_adjustments table exists
    db.prepare(`CREATE TABLE IF NOT EXISTS customer_adjustments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    )`).run();
  } catch (e) {
    console.error('Error creating main tables:', e);
  }

  // Now run all migration/ALTER TABLE code as before
  // Add city column to customers if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(customers)").all();
    const hasCity = columns.some(col => col.name === 'city');
    if (!hasCity) {
      db.prepare('ALTER TABLE customers ADD COLUMN city TEXT').run();
      console.log("Added city column to customers table.");
    }
    // Add balance column to customers if not exists (migration)
    const hasBalance = columns.some(col => col.name === 'balance');
    if (!hasBalance) {
      db.prepare('ALTER TABLE customers ADD COLUMN balance REAL DEFAULT 0').run();
      db.prepare('UPDATE customers SET balance = 0 WHERE balance IS NULL').run();
      console.log('Added balance column to customers table and initialized values.');
    }
    // Add created_at column to customers if not exists (migration)
    const hasCreatedAt = columns.some(col => col.name === 'created_at');
    if (!hasCreatedAt) {
      db.prepare('ALTER TABLE customers ADD COLUMN created_at DATETIME').run();
      // Set created_at for existing rows
      db.prepare("UPDATE customers SET created_at = datetime('now') WHERE created_at IS NULL").run();
      console.log('Added created_at column to customers table and initialized values.');
    }
    // Add notes column to customers if not exists (migration)
    const hasNotes = columns.some(col => col.name === 'notes');
    if (!hasNotes) {
      db.prepare('ALTER TABLE customers ADD COLUMN notes TEXT').run();
      console.log('Added notes column to customers table.');
    }
  } catch (e) {
    console.error("Error ensuring city column in customers table:", e);
  }
  // Add due_date column to sales if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(sales)").all();
    const hasDueDate = columns.some(col => col.name === 'due_date');
    if (!hasDueDate) {
      db.prepare('ALTER TABLE sales ADD COLUMN due_date TEXT').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add receipt_number column to sales if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(sales)").all();
    const hasReceiptNumber = columns.some(col => col.name === 'receipt_number');
    if (!hasReceiptNumber) {
      db.prepare('ALTER TABLE sales ADD COLUMN receipt_number TEXT').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add name column to users if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(users)").all();
    const migrations = [
      { name: 'name', sql: "ALTER TABLE users ADD COLUMN name TEXT" },
      { name: 'email', sql: "ALTER TABLE users ADD COLUMN email TEXT" },
      { name: 'department', sql: "ALTER TABLE users ADD COLUMN department TEXT" },
      { name: 'last_login', sql: "ALTER TABLE users ADD COLUMN last_login DATETIME" },
      { name: 'status', sql: "ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'active'" },
      { name: 'invite_pending', sql: "ALTER TABLE users ADD COLUMN invite_pending INTEGER DEFAULT 0" }
    ];
    for (const m of migrations) {
      if (!columns.some(col => col.name === m.name)) {
        try { db.prepare(m.sql).run(); } catch (e) { /* ignore if already exists */ }
      }
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add sku column to products if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(products)").all();
    const hasSku = columns.some(col => col.name === 'sku');
    if (!hasSku) {
      db.prepare('ALTER TABLE products ADD COLUMN sku TEXT').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }

  // Add created_by column to products if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(products)").all();
    const hasCreatedBy = columns.some(col => col.name === 'created_by');
    if (!hasCreatedBy) {
      db.prepare('ALTER TABLE products ADD COLUMN created_by TEXT').run();
      console.log('Added created_by column to products table.');
    }
  } catch (e) {
    console.error('Migration error (created_by):', e);
  }

  // Add vendor_id column to products if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(products)").all();
    const hasVendorId = columns.some(col => col.name === 'vendor_id');
    if (!hasVendorId) {
      db.prepare('ALTER TABLE products ADD COLUMN vendor_id INTEGER REFERENCES vendors(id)').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add loyalty_points column to customers if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(customers)").all();
    const hasLoyaltyPoints = columns.some(col => col.name === 'loyalty_points');
    if (!hasLoyaltyPoints) {
      db.prepare('ALTER TABLE customers ADD COLUMN loyalty_points INTEGER DEFAULT 0').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add sale_id column to deleted_sales if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(deleted_sales)").all();
    const hasSaleId = columns.some(col => col.name === 'sale_id');
    if (!hasSaleId) {
      db.prepare('ALTER TABLE deleted_sales ADD COLUMN sale_id INTEGER').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add taken_out_at column to items_taken_out if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(items_taken_out)").all();
    const hasTakenOutAt = columns.some(col => col.name === 'taken_out_at');
    if (!hasTakenOutAt) {
      db.prepare('ALTER TABLE items_taken_out ADD COLUMN taken_out_at DATETIME DEFAULT CURRENT_TIMESTAMP').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add from_item_id column to items_transformed if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(items_transformed)").all();
    const hasFromItemId = columns.some(col => col.name === 'from_item_id');
    if (!hasFromItemId) {
      db.prepare('ALTER TABLE items_transformed ADD COLUMN from_item_id INTEGER').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add from_product_id column to items_transformed if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(items_transformed)").all();
    const hasFromProductId = columns.some(col => col.name === 'from_product_id');
    if (!hasFromProductId) {
      db.prepare('ALTER TABLE items_transformed ADD COLUMN from_product_id INTEGER REFERENCES products(id)').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add to_product_id column to items_transformed if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(items_transformed)").all();
    const hasToProductId = columns.some(col => col.name === 'to_product_id');
    if (!hasToProductId) {
      db.prepare('ALTER TABLE items_transformed ADD COLUMN to_product_id INTEGER REFERENCES products(id)').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add sale_id column to voided_sales if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(voided_sales)").all();
    const hasSaleId = columns.some(col => col.name === 'sale_id');
    if (!hasSaleId) {
      db.prepare('ALTER TABLE voided_sales ADD COLUMN sale_id INTEGER').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add quantity column to voided_sales if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(voided_sales)").all();
    const hasQuantity = columns.some(col => col.name === 'quantity');
    if (!hasQuantity) {
      db.prepare('ALTER TABLE voided_sales ADD COLUMN quantity INTEGER DEFAULT 0').run();
      console.log('Added quantity column to voided_sales table.');
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add reason column to sales_return_items if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(sales_return_items)").all();
    const hasReason = columns.some(col => col.name === 'reason');
    if (!hasReason) {
      db.prepare('ALTER TABLE sales_return_items ADD COLUMN reason TEXT').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add total_refund column to sales_return_items if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(sales_return_items)").all();
    const hasTotalRefund = columns.some(col => col.name === 'total_refund');
    if (!hasTotalRefund) {
      db.prepare('ALTER TABLE sales_return_items ADD COLUMN total_refund REAL').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add quantity_returned column to sales_return_items if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(sales_return_items)").all();
    const hasQuantityReturned = columns.some(col => col.name === 'quantity_returned');
    if (!hasQuantityReturned) {
      db.prepare('ALTER TABLE sales_return_items ADD COLUMN quantity_returned INTEGER').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add return_id column to sales_return_items if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(sales_return_items)").all();
    const hasReturnId = columns.some(col => col.name === 'return_id');
    if (!hasReturnId) {
      db.prepare('ALTER TABLE sales_return_items ADD COLUMN return_id INTEGER').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add status column to sales_returns if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(sales_returns)").all();
    const hasStatus = columns.some(col => col.name === 'status');
    if (!hasStatus) {
      db.prepare('ALTER TABLE sales_returns ADD COLUMN status TEXT DEFAULT "returned"').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add return_reason column to sales_returns if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(sales_returns)").all();
    const hasReturnReason = columns.some(col => col.name === 'return_reason');
    if (!hasReturnReason) {
      db.prepare('ALTER TABLE sales_returns ADD COLUMN return_reason TEXT').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add total_refund column to sales_returns if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(sales_returns)").all();
    const hasTotalRefund = columns.some(col => col.name === 'total_refund');
    if (!hasTotalRefund) {
      db.prepare('ALTER TABLE sales_returns ADD COLUMN total_refund REAL').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add original_sale_id column to sales_returns if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(sales_returns)").all();
    const hasOriginalSaleId = columns.some(col => col.name === 'original_sale_id');
    if (!hasOriginalSaleId) {
      db.prepare('ALTER TABLE sales_returns ADD COLUMN original_sale_id INTEGER').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add sales_returns table if not exists
  try {
    db.prepare(`CREATE TABLE IF NOT EXISTS sales_returns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER,
      customer_id INTEGER,
      return_date TEXT,
      total_amount REAL,
      reason TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sale_id) REFERENCES sales(id),
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    )`).run();
  } catch (e) {
    // Ignore if already exists
  }

  // Add sales_return_items table if not exists
  try {
    db.prepare(`CREATE TABLE IF NOT EXISTS sales_return_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sales_return_id INTEGER,
      product_id INTEGER,
      quantity INTEGER,
      unit_price REAL,
      total_price REAL,
      FOREIGN KEY (sales_return_id) REFERENCES sales_returns(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )`).run();
  } catch (e) {
    // Ignore if already exists
  }
  // Ensure supplier_statement_entries table exists before altering
  try {
    db.prepare(`CREATE TABLE IF NOT EXISTS supplier_statement_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplier_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      description TEXT,
      debit REAL DEFAULT 0,
      credit REAL DEFAULT 0,
      balance REAL DEFAULT 0,
      reference TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
    )`).run();
  } catch (e) {
    console.error('Error creating supplier_statement_entries table:', e);
  }
  // Add notes column to supplier_statement_entries if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(supplier_statement_entries)").all();
    const hasNotes = columns.some(col => col.name === 'notes');
    if (!hasNotes) {
      db.prepare('ALTER TABLE supplier_statement_entries ADD COLUMN notes TEXT').run();
      console.log('Added notes column to supplier_statement_entries');
    }
  } catch (e) {
    console.error('Error ensuring notes column in supplier_statement_entries:', e);
  }
  // Add type column to supplier_statement_entries if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(supplier_statement_entries)").all();
    const hasType = columns.some(col => col.name === 'type');
    if (!hasType) {
      db.prepare('ALTER TABLE supplier_statement_entries ADD COLUMN type TEXT').run();
      console.log('Added type column to supplier_statement_entries');
    }
  } catch (e) {
    console.error('Error ensuring type column in supplier_statement_entries:', e);
  }
  // Ensure supplier_receipts table exists before altering
  try {
    db.prepare(`CREATE TABLE IF NOT EXISTS supplier_receipts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplier_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      receipt_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      reference TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplier_id) REFERENCES suppliers (id)
    )`).run();
  } catch (e) {
    console.error('Error creating supplier_receipts table:', e);
  }
  // Add reference_number column to supplier_receipts if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(supplier_receipts)").all();
    const hasReferenceNumber = columns.some(col => col.name === 'reference_number');
    if (!hasReferenceNumber) {
      db.prepare('ALTER TABLE supplier_receipts ADD COLUMN reference_number TEXT').run();
      console.log('Added reference_number column to supplier_receipts');
    }
  } catch (e) {
    console.error('Error ensuring reference_number column in supplier_receipts:', e);
  }
  // Add payment_method column to supplier_receipts if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(supplier_receipts)").all();
    const hasPaymentMethod = columns.some(col => col.name === 'payment_method');
    if (!hasPaymentMethod) {
      db.prepare('ALTER TABLE supplier_receipts ADD COLUMN payment_method TEXT').run();
      console.log('Added payment_method column to supplier_receipts');
    }
  } catch (e) {
    console.error('Error ensuring payment_method column in supplier_receipts:', e);
  }
  // Add reason column to goods_return_items if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(goods_return_items)").all();
    const hasReason = columns.some(col => col.name === 'reason');
    if (!hasReason) {
      db.prepare('ALTER TABLE goods_return_items ADD COLUMN reason TEXT').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add notes column to goods_returns if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(goods_returns)").all();
    const hasNotes = columns.some(col => col.name === 'notes');
    if (!hasNotes) {
      db.prepare('ALTER TABLE goods_returns ADD COLUMN notes TEXT').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add total_amount column to goods_returns if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(goods_returns)").all();
    const hasTotalAmount = columns.some(col => col.name === 'total_amount');
    if (!hasTotalAmount) {
      db.prepare('ALTER TABLE goods_returns ADD COLUMN total_amount REAL').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add return_date column to goods_returns if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(goods_returns)").all();
    const hasReturnDate = columns.some(col => col.name === 'return_date');
    if (!hasReturnDate) {
      db.prepare('ALTER TABLE goods_returns ADD COLUMN return_date TEXT').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add reference_number column to goods_returns if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(goods_returns)").all();
    const hasReferenceNumber = columns.some(col => col.name === 'reference_number');
    if (!hasReferenceNumber) {
      db.prepare('ALTER TABLE goods_returns ADD COLUMN reference_number TEXT').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add goods_returns table if not exists
  try {
    db.prepare(`CREATE TABLE IF NOT EXISTS goods_returns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_number TEXT,
      supplier_id INTEGER,
      date TEXT,
      total REAL,
      status TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
    )`).run();
  } catch (e) {
    // Ignore if already exists
  }
  // Add goods_return_items table if not exists
  try {
    db.prepare(`CREATE TABLE IF NOT EXISTS goods_return_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      return_id INTEGER,
      product_id INTEGER,
      quantity_returned INTEGER,
      unit_cost REAL,
      total_cost REAL,
      FOREIGN KEY (return_id) REFERENCES goods_returns(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )`).run();
  } catch (e) {
    // Ignore if already exists
  }
  // Add cost_price column to products if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(products)").all();
    const hasCostPrice = columns.some(col => col.name === 'cost_price');
    if (!hasCostPrice) {
      db.prepare('ALTER TABLE products ADD COLUMN cost_price REAL DEFAULT 0').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add goods_receipt_items table if not exists
  try {
    db.prepare(`CREATE TABLE IF NOT EXISTS goods_receipt_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity_received INTEGER NOT NULL,
      unit_cost REAL NOT NULL,
      total_cost REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (receipt_id) REFERENCES goods_receipts(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )`).run();
  } catch (e) {
    // Ignore if already exists
  }
  // Add status column to goods_receipts if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(goods_receipts)").all();
    const hasStatus = columns.some(col => col.name === 'status');
    if (!hasStatus) {
      db.prepare('ALTER TABLE goods_receipts ADD COLUMN status TEXT DEFAULT "received"').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add goods_receipts table if not exists
  try {
    db.prepare(`CREATE TABLE IF NOT EXISTS goods_receipts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplier_id INTEGER,
      receipt_number TEXT,
      date TEXT,
      total REAL,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
    )`).run();
  } catch (e) {
    // Ignore if already exists
  }
  // Add code column to categories if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(categories)").all();
    const hasCode = columns.some(col => col.name === 'code');
    if (!hasCode) {
      db.prepare('ALTER TABLE categories ADD COLUMN code TEXT').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add hs_codes table if not exists
  try {
    db.prepare(`CREATE TABLE IF NOT EXISTS hs_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL
    )`).run();
  } catch (e) {
    // Ignore if already exists
  }
  // Add hs_code to products if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(products)").all();
    const hasHSCode = columns.some(col => col.name === 'hs_code');
    if (!hasHSCode) {
      db.prepare('ALTER TABLE products ADD COLUMN hs_code TEXT').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  // Add units table if not exists
  try {
    db.prepare(`CREATE TABLE IF NOT EXISTS units (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      abbreviation TEXT NOT NULL,
      type TEXT NOT NULL
    )`).run();
  } catch (e) {
    // Ignore if already exists
  }

  // Add unit_id to products if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(products)").all();
    const hasUnitId = columns.some(col => col.name === 'unit_id');
    if (!hasUnitId) {
      db.prepare('ALTER TABLE products ADD COLUMN unit_id INTEGER').run();
    }
  } catch (e) {
    // Ignore if already exists
  }
  // Add code column to categories if not exists (migration)
  try {
    db.prepare('ALTER TABLE categories ADD COLUMN code TEXT').run();
  } catch (e) {
    // Ignore if already exists
  }

  // Add supplier_id to products if not exists (robust migration)
  try {
    const columns = db.prepare("PRAGMA table_info(products)").all();
    const hasSupplierId = columns.some(col => col.name === 'supplier_id');
    if (!hasSupplierId) {
      db.prepare('ALTER TABLE products ADD COLUMN supplier_id INTEGER').run();
    }
  } catch (e) {
    // Ignore if already exists or migration fails
  }
  const tables = `
    -- Users table
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'cashier',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Product categories
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Products/Items
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      barcode TEXT UNIQUE,
      name TEXT NOT NULL,
      description TEXT,
      category_id INTEGER,
      supplier_id INTEGER,
      buying_price REAL DEFAULT 0,
      selling_price REAL NOT NULL,
      stock_quantity INTEGER DEFAULT 0,
      min_stock_level INTEGER DEFAULT 0,
      unit_id INTEGER,
      unit_of_measure TEXT DEFAULT 'pcs',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories (id),
      FOREIGN KEY (supplier_id) REFERENCES suppliers (id),
      FOREIGN KEY (unit_id) REFERENCES units (id)
    );

    -- Suppliers
    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      contact_person TEXT,
      phone TEXT,
      email TEXT,
      address TEXT,
      balance REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Customers
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      address TEXT,
      loyalty_points INTEGER DEFAULT 0,
      balance REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Sales
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT UNIQUE NOT NULL,
      customer_id INTEGER,
      user_id INTEGER NOT NULL,
      total_amount REAL NOT NULL,
      paid_amount REAL NOT NULL,
      change_amount REAL DEFAULT 0,
      payment_method TEXT DEFAULT 'cash',
      status TEXT DEFAULT 'completed',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers (id),
      FOREIGN KEY (user_id) REFERENCES users (id)
    );

    -- Sale items
    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      total_price REAL NOT NULL,
      FOREIGN KEY (sale_id) REFERENCES sales (id),
      FOREIGN KEY (product_id) REFERENCES products (id)
    );

    -- Stock movements
    CREATE TABLE IF NOT EXISTS stock_movements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      movement_type TEXT NOT NULL, -- 'in', 'out', 'adjustment'
      quantity INTEGER NOT NULL,
      reference_type TEXT, -- 'sale', 'purchase', 'adjustment'
      reference_id INTEGER,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products (id)
    );

    -- Purchases
    CREATE TABLE IF NOT EXISTS purchases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplier_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      total_amount REAL NOT NULL,
      paid_amount REAL DEFAULT 0,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplier_id) REFERENCES suppliers (id),
      FOREIGN KEY (user_id) REFERENCES users (id)
    );

    -- Purchase items
    CREATE TABLE IF NOT EXISTS purchase_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      purchase_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      total_price REAL NOT NULL,
      FOREIGN KEY (purchase_id) REFERENCES purchases (id),
      FOREIGN KEY (product_id) REFERENCES products (id)
    );

    -- Settings
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    -- Supplier Payments
    CREATE TABLE IF NOT EXISTS supplier_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplier_id INTEGER NOT NULL,
      receipt_id INTEGER,
      amount REAL NOT NULL,
      payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      supplier_type TEXT,
      reference TEXT UNIQUE NOT NULL,
      payment_method TEXT CHECK(payment_method IN ('mobile money', 'bank transfer', 'cash', 'cheque')) NOT NULL,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplier_id) REFERENCES suppliers (id),
      FOREIGN KEY (receipt_id) REFERENCES goods_receipts (id)
    );

    -- Customer Payments
    CREATE TABLE IF NOT EXISTS customer_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      reference TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers (id)
    );

    -- Loyalty Rewards
    -- Supplier Receipts
    -- Customer Cash Payments
    CREATE TABLE IF NOT EXISTS customer_cash_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      reference TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers (id)
    );

    -- Loyalty Redemptions
    CREATE TABLE IF NOT EXISTS loyalty_redemptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      points_redeemed INTEGER NOT NULL,
      reward TEXT,
      reward_id INTEGER,
      redeemed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers (id)
    );

    CREATE TABLE IF NOT EXISTS supplier_receipts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplier_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      receipt_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      supplier_type TEXT,
      reference TEXT UNIQUE NOT NULL,
      payment_method TEXT CHECK(payment_method IN ('mobile money', 'bank transfer', 'cash', 'cheque')) NOT NULL,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplier_id) REFERENCES suppliers (id)
    );
    CREATE TABLE IF NOT EXISTS loyalty_rewards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      points INTEGER NOT NULL,
      reward TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers (id)
    );
  `;

  db.exec(tables);

  // Helper to generate unique reference number
  function generateReference(prefix = 'REF') {
    const now = new Date();
    return `${prefix}-${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}-${now.getHours().toString().padStart(2, '0')}${now.getMinutes().toString().padStart(2, '0')}${now.getSeconds().toString().padStart(2, '0')}-${Math.floor(Math.random() * 10000)}`;
  }

  // IPC for creating supplier payment with auto reference
  ipcMain.handle('create-supplier-payment', async (event, payment) => {
    const reference = generateReference('PAY');
    db.prepare(`INSERT INTO supplier_payments (supplier_id, receipt_id, amount, payment_date, supplier_type, reference, payment_method, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(
        payment.supplier_id,
        payment.receipt_id || null,
        payment.amount,
        payment.payment_date || new Date().toISOString(),
        payment.supplier_type,
        reference,
        payment.payment_method,
        payment.notes || null
      );
    return { success: true, reference };
  });

  // IPC for creating supplier receipt with auto reference
  ipcMain.handle('create-supplier-receipt', async (event, receipt) => {
    const reference = generateReference('REC');
    db.prepare(`INSERT INTO supplier_receipts (supplier_id, amount, receipt_date, supplier_type, reference, payment_method, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(receipt.supplier_id, receipt.amount, receipt.receipt_date || new Date().toISOString(), receipt.supplier_type, reference, receipt.payment_method, receipt.notes || null);
    return { success: true, reference };
  });
  // --- LOYALTY POINTS MANAGEMENT IPC HANDLERS ---
  // Adjust loyalty points (add/remove/adjust)
  ipcMain.handle('loyalty-adjust-points', async (event, { customerId, points, type, reason, notes, userId }) => {
    try {
      if (!customerId || !Number.isInteger(points) || !['add','remove','adjust'].includes(type)) {
        throw new Error('Invalid parameters');
      }
      // Update customer points
      const customer = db.prepare('SELECT loyalty_points FROM customers WHERE id = ?').get(customerId);
      if (!customer) throw new Error('Customer not found');
      let newPoints = customer.loyalty_points;
      if (type === 'add' || (type === 'adjust' && points > 0)) newPoints += Math.abs(points);
      else if (type === 'remove' || (type === 'adjust' && points < 0)) newPoints -= Math.abs(points);
      if (newPoints < 0) newPoints = 0;
      db.prepare('UPDATE customers SET loyalty_points = ? WHERE id = ?').run(newPoints, customerId);
      // Log transaction
      db.prepare(`INSERT INTO loyalty_transactions (customer_id, points, type, reason, notes, created_by) VALUES (?, ?, ?, ?, ?, ?)`)
        .run(customerId, points, type, reason || null, notes || null, userId || null);
      return { success: true, newPoints };
    } catch (e) {
      return { success: false, message: e.message };
    }
  });

  // Redeem loyalty points for a reward
  ipcMain.handle('loyalty-redeem', async (event, { customerId, points, reward, rewardId, userId }) => {
    try {
      if (!customerId || !Number.isInteger(points) || points <= 0) throw new Error('Invalid parameters');
      const customer = db.prepare('SELECT loyalty_points FROM customers WHERE id = ?').get(customerId);
      if (!customer) throw new Error('Customer not found');
      if (customer.loyalty_points < points) throw new Error('Not enough points');
      // Deduct points
      db.prepare('UPDATE customers SET loyalty_points = loyalty_points - ? WHERE id = ?').run(points, customerId);
      // Log redemption
      db.prepare(`INSERT INTO loyalty_redemptions (customer_id, points_redeemed, reward, reward_id) VALUES (?, ?, ?, ?)`)
        .run(customerId, points, reward || null, rewardId || null);
      db.prepare(`INSERT INTO loyalty_transactions (customer_id, points, type, reason, notes, created_by) VALUES (?, ?, 'redeemed', ?, ?, ?)`)
        .run(customerId, -points, 'Reward redemption', reward || null, userId || null);
      return { success: true };
    } catch (e) {
      return { success: false, message: e.message };
    }
  });

  // Fetch loyalty point transaction history for a customer
  ipcMain.handle('loyalty-transaction-history', async (event, { customerId }) => {
    try {
      const rows = db.prepare(`SELECT * FROM loyalty_transactions WHERE customer_id = ? ORDER BY transaction_date DESC, id DESC`).all(customerId);
      return { success: true, transactions: rows };
    } catch (e) {
      return { success: false, message: e.message };
    }
  });

  // Fetch available loyalty rewards (global, not per customer)
  ipcMain.handle('loyalty-rewards-list', async () => {
    try {
      const rows = db.prepare(`SELECT * FROM loyalty_rewards ORDER BY points ASC`).all();
      return { success: true, rewards: rows };
    } catch (e) {
      return { success: false, message: e.message };
    }
  });

  // Add a new loyalty reward (admin only)
  ipcMain.handle('loyalty-rewards-add', async (event, { points, reward, userId }) => {
    try {
      if (!points || !reward) throw new Error('Invalid parameters');
      db.prepare(`INSERT INTO loyalty_rewards (customer_id, points, reward) VALUES (?, ?, ?)`)
        .run(null, points, reward);
      return { success: true };
    } catch (e) {
      return { success: false, message: e.message };
    }
  });

  // Remove a loyalty reward (admin only)
  ipcMain.handle('loyalty-rewards-remove', async (event, { rewardId }) => {
    try {
      db.prepare(`DELETE FROM loyalty_rewards WHERE id = ?`).run(rewardId);
      return { success: true };
    } catch (e) {
      return { success: false, message: e.message };
    }
  });
}


function insertSampleData() {
  // Insert default admin user if users table is empty
  // Removed default admin user creation for production security

  // Do not insert any other sample/demo data. Only create tables if needed.
}

// Ensure default user exists (call this after database initialization)
// Removed ensureDefaultUser for production security

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, '..', 'assets', 'icon.png'),
    show: false
  });


  const startUrl = isDev
    ? 'http://localhost:5173'
    : `file://${path.join(__dirname, '../dist/index.html')}`;
  mainWindow.loadURL(startUrl);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.webContents.openDevTools(); // Always open DevTools for debugging
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Show a dialog if the renderer process crashes
  mainWindow.webContents.on('render-process-gone', (event, details) => {
    dialog.showErrorBox('Renderer Process Crashed', `Reason: ${details.reason}\nExit code: ${details.exitCode}`);
  });

  // Create application menu
  createMenu();
}

function createMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'New Sale',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            mainWindow.webContents.send('navigate-to', '/pos');
          }
        },
        {
          label: 'Settings',
          accelerator: 'CmdOrCtrl+,',
          click: () => {
            mainWindow.webContents.send('navigate-to', '/settings');
          }
        },
        { type: 'separator' },
        {
          label: 'Exit',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Dashboard',
          accelerator: 'CmdOrCtrl+D',
          click: () => {
            mainWindow.webContents.send('navigate-to', '/');
          }
        },
        {
          label: 'Products',
          accelerator: 'CmdOrCtrl+P',
          click: () => {
            mainWindow.webContents.send('navigate-to', '/products');
          }
        },
        {
          label: 'Customers',
          accelerator: 'CmdOrCtrl+U',
          click: () => {
            mainWindow.webContents.send('navigate-to', '/customers');
          }
        },
        {
          label: 'Reports',
          accelerator: 'CmdOrCtrl+R',
          click: () => {
            mainWindow.webContents.send('navigate-to', '/reports');
          }
        },
        { type: 'separator' },
        {
          label: 'Reload',
          accelerator: 'CmdOrCtrl+Shift+R',
          click: () => {
            if (mainWindow) mainWindow.reload();
          }
        },
        {
          label: 'Force Reload',
          accelerator: 'CmdOrCtrl+Alt+R',
          click: () => {
            if (mainWindow) mainWindow.webContents.reloadIgnoringCache();
          }
        }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'About Modern POS',
              message: 'Modern POS System',
              detail: 'Version 1.0.0\nA comprehensive offline POS and inventory management system.'
            });
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// Ensure 'quantity' column exists in relevant tables (self-healing migration)
// Ensure 'quantity' column exists in only the correct tables
function ensureQuantityColumn() {
  // Only these tables should have a 'quantity' column
  const tables = [
    { name: 'sale_items', column: 'quantity', type: 'INTEGER', defaultValue: 0 },
    { name: 'purchase_items', column: 'quantity', type: 'INTEGER', defaultValue: 0 },
    { name: 'voided_sales', column: 'quantity', type: 'INTEGER', defaultValue: 0 }
    // Do NOT add 'quantity' to 'products', 'purchases', etc.
  ];
  tables.forEach(({ name, column, type, defaultValue }) => {
    try {
      const info = db.prepare(`PRAGMA table_info(${name})`).all();
      if (!info.some(col => col.name === column)) {
        db.prepare(`ALTER TABLE ${name} ADD COLUMN ${column} ${type} DEFAULT ${defaultValue}`).run();
        console.log(`Added '${column}' column to ${name}`);
      }
    } catch (e) {
      // Table might not exist, ignore
    }
  });
}


// IPC handlers
ipcMain.handle('db-query', async (event, query, params = []) => {
  try {
    const stmt = db.prepare(query);
    if (query.trim().toUpperCase().startsWith('SELECT')) {
      return stmt.all(params);
    } else {
      return stmt.run(params);
    }
  } catch (error) {
    console.error('Database error:', error);
    console.error('Failed query:', query);
    console.error('With params:', params);
    throw error;
  }
});

ipcMain.handle('get-general-settings', async () => {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('general');
  return row ? JSON.parse(row.value) : { language: 'en', dateFormat: 'MM/DD/YYYY' };
});
ipcMain.handle('save-general-settings', async (event, general) => {
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('general', JSON.stringify(general));
  return { success: true };
});

// Store settings
ipcMain.handle('get-store-settings', async () => {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('store');
  return row ? JSON.parse(row.value) : {};
});
ipcMain.handle('save-store-settings', async (event, store) => {
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('store', JSON.stringify(store));
  return { success: true };
});

// User registration
ipcMain.handle('register-user', async (event, userData) => {
  try {
    // Check if username already exists
    const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get(userData.username);
    if (existingUser) {
      return { success: false, message: 'Username already exists' };
    }

    // Validate password requirements
    const passwordErrors = [];
    if (userData.password.length < 8) passwordErrors.push('At least 8 characters');
    if (!/[A-Z]/.test(userData.password)) passwordErrors.push('At least one uppercase letter');
    if (!/[a-z]/.test(userData.password)) passwordErrors.push('At least one lowercase letter');
    if (!/[0-9]/.test(userData.password)) passwordErrors.push('At least one number');
    if (!/[^A-Za-z0-9]/.test(userData.password)) passwordErrors.push('At least one special character');

    if (passwordErrors.length > 0) {
      return { success: false, message: 'Password does not meet requirements: ' + passwordErrors.join(', ') };
    }

    // Insert new user
    const result = db.prepare(
      'INSERT INTO users (username, password, name, role, email, department, status, invite_pending) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      userData.username,
      userData.password,
      userData.name,
      userData.role,
      userData.email || '',
      userData.department || '',
      userData.status || 'active',
      userData.invite_pending ? 1 : 0
    );
    return { success: true, message: 'User registered successfully', userId: result.lastInsertRowid };
  } catch (error) {
    console.error('User registration error:', error);
    return { success: false, message: 'Registration failed: ' + error.message };
  }
});

// Get all users (for admin management)
ipcMain.handle('get-users', async () => {
  try {
  const users = db.prepare('SELECT id, username, name, role, email, department, last_login, status, invite_pending, created_at FROM users ORDER BY created_at DESC').all();
  return { success: true, users };
  } catch (error) {
    console.error('Get users error:', error);
    return { success: false, message: error.message };
  }
});

// Update user
ipcMain.handle('update-user', async (event, userData) => {
  try {
    // Check if username already exists (excluding current user)
    const existingUser = db.prepare('SELECT id FROM users WHERE username = ? AND id != ?').get(userData.username, userData.id);
    if (existingUser) {
      return { success: false, message: 'Username already exists' };
    }

    db.prepare('UPDATE users SET username = ?, name = ?, role = ?, email = ?, department = ?, status = ?, invite_pending = ? WHERE id = ?').run(
      userData.username,
      userData.name,
      userData.role,
      userData.email || '',
      userData.department || '',
      userData.status || 'active',
      userData.invite_pending ? 1 : 0,
      userData.id
    );
    return { success: true, message: 'User updated successfully' };
// Update user status (activate/deactivate)
ipcMain.handle('update-user-status', async (event, { id, status }) => {
  try {
    db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, id);
    return { success: true };
  } catch (error) {
    return { success: false, message: error.message };
  }
});
  } catch (error) {
    console.error('Update user error:', error);
    return { success: false, message: error.message };
  }
});

// Delete user
ipcMain.handle('delete-user', async (event, userId) => {
  try {
    // Prevent deleting the last admin user
    const adminCount = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'admin'").get();
    const userToDelete = db.prepare('SELECT role FROM users WHERE id = ?').get(userId);

    if (adminCount.count === 1 && userToDelete.role === 'admin') {
      return { success: false, message: 'Cannot delete the last admin user' };
    }

    // Prevent deleting users referenced in sales
    const salesCount = db.prepare('SELECT COUNT(*) as count FROM sales WHERE user_id = ?').get(userId);
    if (salesCount.count > 0) {
      return { success: false, message: 'Cannot delete user: this user is referenced in sales records.' };
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    return { success: true, message: 'User deleted successfully' };
  } catch (error) {
    console.error('Delete user error:', error);
    return { success: false, message: error.message };
  }
});

// Password update
ipcMain.handle('update-user-password', async (event, { username, currentPassword, newPassword }) => {

  // Debug logging
  console.log('[ChangePassword] Attempt:', { username, currentPassword });
  const user = db.prepare('SELECT * FROM users WHERE username = ? AND password = ?').get(username, currentPassword);
  console.log('[ChangePassword] User lookup result:', user);
  if (!user) return { success: false, message: 'Current password is incorrect.' };

  // Password requirements: min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char
  const requirements = [
    { test: /.{8,}/, message: 'At least 8 characters' },
    { test: /[A-Z]/, message: 'At least one uppercase letter' },
    { test: /[a-z]/, message: 'At least one lowercase letter' },
    { test: /[0-9]/, message: 'At least one number' },
    { test: /[^A-Za-z0-9]/, message: 'At least one special character' }
  ];
  const failed = requirements.filter(r => !r.test.test(newPassword));
  if (failed.length > 0) {
    return { success: false, message: 'Password does not meet requirements: ' + failed.map(f => f.message).join(', ') };
  }

  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(newPassword, user.id);
  return { success: true };
});




// Notification settings
ipcMain.handle('get-notification-settings', async () => {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('notifications');
  return row ? JSON.parse(row.value) : {
    lowStockAlerts: true,
    salesReports: true,
    systemUpdates: false,
    emailNotifications: true
  };
});
ipcMain.handle('save-notification-settings', async (event, notifications) => {
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('notifications', JSON.stringify(notifications));
  return { success: true };
});

// Printer settings (support both system and USB/Bluetooth printers)
const escpos = require('escpos');
let EscposUSB, EscposBluetooth;
try {
  EscposUSB = require('escpos-usb');
  escpos.USB = EscposUSB;
} catch (e) {
  EscposUSB = null;
}
try {
  EscposBluetooth = require('escpos-bluetooth');
  escpos.Bluetooth = EscposBluetooth;
} catch (e) {
  EscposBluetooth = null;
}

ipcMain.handle('list-printers', async () => {
  if (!mainWindow) return [];
  // System printers (Windows, CUPS, etc.)
  const printersRaw = await mainWindow.webContents.getPrintersAsync();
  const systemPrinters = printersRaw.map(p => ({
    name: p.name,
    type: 'system',
    displayName: p.displayName || p.name
  }));
  // USB printers (escpos)
  let usbPrinters = [];
  if (EscposUSB) {
    try {
      usbPrinters = EscposUSB.findPrinter().map(dev => ({
        name: dev.deviceDescriptor ? `USB:${dev.deviceDescriptor.idVendor}:${dev.deviceDescriptor.idProduct}` : 'USB Printer',
        type: 'usb',
        displayName: 'USB ESC/POS Printer'
      }));
    } catch (e) {
      usbPrinters = [];
    }
  }
  // Bluetooth printers (escpos)
  let btPrinters = [];
  if (EscposBluetooth) {
    // NOTE: Listing Bluetooth printers may require custom scanning logic or user input
    // Here we just provide a placeholder
    btPrinters = [{ name: 'BT:Scan', type: 'bluetooth', displayName: 'Scan for Bluetooth Printer' }];
  }
  return [...systemPrinters, ...usbPrinters, ...btPrinters];
});

ipcMain.handle('get-printer-settings', async () => {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('printer');
  // Default structure includes type and name
  return row ? JSON.parse(row.value) : { type: '', name: '', paperSize: '80mm', printLogos: true, printBarcode: true };
});

ipcMain.handle('save-printer-settings', async (event, printer) => {
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('printer', JSON.stringify(printer));
  return { success: true };
});

ipcMain.handle('test-print', async (event, printerSettings) => {
  try {
    if (!printerSettings || !printerSettings.type || !printerSettings.name) throw new Error('No printer selected');
    if (printerSettings.type === 'system') {
      mainWindow.webContents.print({ deviceName: printerSettings.name }, (success, errorType) => {
        if (!success) throw new Error(errorType);
      });
      return { success: true };
    } else if (printerSettings.type === 'usb' && EscposUSB) {
      // Simple test print for USB ESC/POS
      const device = new escpos.USB();
      const printer = new escpos.Printer(device);
      device.open(function(error){
        if (error) throw error;
        printer.text('Test Print - USB ESC/POS').cut().close();
      });
      return { success: true };
    } else if (printerSettings.type === 'bluetooth' && EscposBluetooth) {
      // Placeholder for Bluetooth test print
      // You may need to implement device selection and pairing
      return { success: false, message: 'Bluetooth test print not implemented. Please scan and pair manually.' };
    } else {
      throw new Error('Unsupported printer type or driver not installed');
    }
  } catch (e) {
    return { success: false, message: e.message };
  }
});

ipcMain.handle('get-dashboard-stats', async () => {
  try {
    const stats = {
      todaySales: db.prepare(`
        SELECT COALESCE(SUM(total_amount), 0) as amount, COUNT(*) as count 
        FROM sales 
        WHERE DATE(created_at) = DATE('now')
      `).get(),

      totalCustomers: db.prepare('SELECT COUNT(*) as count FROM customers').get(),

      totalProducts: db.prepare('SELECT COUNT(*) as count FROM products').get(),

      lowStockItems: db.prepare(`
        SELECT COUNT(*) as count 
        FROM products 
        WHERE stock_quantity <= min_stock_level
      `).get(),

      recentSales: db.prepare(`
        SELECT s.*, c.name as customer_name 
        FROM sales s 
        LEFT JOIN customers c ON s.customer_id = c.id 
        ORDER BY s.created_at DESC 
        LIMIT 5
      `).all(),

      topProducts: db.prepare(`
        SELECT p.name, SUM(si.quantity) as sold_quantity, SUM(si.total_price) as revenue
        FROM sale_items si
        JOIN products p ON si.product_id = p.id
        JOIN sales s ON si.sale_id = s.id
        WHERE DATE(s.created_at) >= DATE('now', '-7 days')
        GROUP BY p.id
        ORDER BY sold_quantity DESC
        LIMIT 5
      `).all(),

      salesChart: db.prepare(`
        SELECT DATE(created_at) as date, SUM(total_amount) as total
        FROM sales
        WHERE DATE(created_at) >= DATE('now', '-7 days')
        GROUP BY DATE(created_at)
        ORDER BY date
      `).all()
    };

    return stats;
  } catch (error) {
    console.error('Dashboard stats error:', error);
    throw error;
  }
});

// Items Dashboard Data
ipcMain.handle('get-items-data', async () => {
  try {
    const totalProducts = db.prepare('SELECT COUNT(*) as count FROM products').get();
    const categories = db.prepare('SELECT COUNT(DISTINCT category_id) as count FROM products WHERE category_id IS NOT NULL').get();
    const lowStock = db.prepare('SELECT COUNT(*) as count FROM products WHERE stock_quantity <= min_stock_level').get();
    const outOfStock = db.prepare('SELECT COUNT(*) as count FROM products WHERE stock_quantity = 0').get();
    const totalValue = db.prepare('SELECT SUM(selling_price * stock_quantity) as value FROM products').get();

    const categoryBreakdown = db.prepare(`
      SELECT c.name, COUNT(p.id) as count, SUM(p.selling_price * p.stock_quantity) as value
      FROM categories c
      LEFT JOIN products p ON c.id = p.category_id
      GROUP BY c.id, c.name
    `).all();

    const lowStockItems = db.prepare(`
      SELECT p.name, p.stock_quantity as current, p.min_stock_level as minimum, c.name as category
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.stock_quantity <= p.min_stock_level
      ORDER BY p.stock_quantity ASC
      LIMIT 10
    `).all();

    return {
      summary: {
        totalProducts: totalProducts?.count || 0,
        productGroups: categories?.count || 0,
        lowStockItems: lowStock?.count || 0,
        outOfStock: outOfStock?.count || 0,
        totalValue: totalValue?.value || 0
      },
      categories: categoryBreakdown || [],
      lowStockItems: lowStockItems || []
    };
  } catch (error) {
    console.error('Items data error:', error);
    throw error;
  }
});

// Customers Dashboard Data
ipcMain.handle('get-customers-data', async () => {
  try {
    const totalCustomers = db.prepare('SELECT COUNT(*) as count FROM customers').get();
    const loyaltyMembers = db.prepare('SELECT COUNT(*) as count FROM customers WHERE loyalty_points > 0').get();
    const vipCustomers = db.prepare('SELECT COUNT(*) as count FROM customers WHERE loyalty_points >= 1000').get();
    const totalSales = db.prepare('SELECT COALESCE(SUM(total_amount), 0) as amount FROM sales').get();

    const topCustomers = db.prepare(`
      SELECT c.*, COALESCE(SUM(s.total_amount), 0) as totalSpent, COUNT(s.id) as visits
      FROM customers c
      LEFT JOIN sales s ON c.id = s.customer_id
      GROUP BY c.id
      ORDER BY totalSpent DESC
      LIMIT 10
    `).all();

    const recentPayments = db.prepare(`
      SELECT c.name as customer, s.total_amount as amount, s.payment_method as method, s.created_at as date
      FROM sales s
      JOIN customers c ON s.customer_id = c.id
      ORDER BY s.created_at DESC
      LIMIT 5
    `).all();

    return {
      summary: {
        totalCustomers: totalCustomers?.count || 0,
        loyaltyMembers: loyaltyMembers?.count || 0,
        vipCustomers: vipCustomers?.count || 0,
        totalSales: totalSales?.amount || 0
      },
      topCustomers: topCustomers || [],
      recentPayments: recentPayments || []
    };
  } catch (error) {
    console.error('Customers data error:', error);
    throw error;
  }
});



// Customers with Outstanding or Credit Balance (for dashboard)
ipcMain.handle('customers-with-balance-list', async () => {
  try {
    // Return all customers with non-zero balance (positive = credit, negative = owes)
    const customers = db.prepare(`
      SELECT * FROM customers WHERE balance != 0 ORDER BY ABS(balance) DESC
    `).all();
    return customers;
  } catch (error) {
    console.error('Error fetching customers with outstanding/credit balance:', error);
    throw error;
  }
});
console.log('[IPC] Registered customers-with-balance-list handler');

// Suppliers Dashboard Data

// Reports Dashboard Data
ipcMain.handle('get-reports-dashboard-data', async (event, { period }) => {
  try {
    // Example: Fetch summary stats for the reports dashboard
    // You can expand this as needed for more detailed analytics
    const salesSummary = db.prepare(`
      SELECT COALESCE(SUM(total_amount), 0) as totalSales, COUNT(*) as salesCount
      FROM sales
      WHERE DATE(created_at) >= DATE('now', ?)
    `).get(period === 'month' ? '-1 month' : '-7 days');

    const topItems = db.prepare(`
      SELECT p.name, SUM(si.quantity) as sold_quantity, SUM(si.total_price) as revenue
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      JOIN sales s ON si.sale_id = s.id
      WHERE DATE(s.created_at) >= DATE('now', ?)
      GROUP BY p.id
      ORDER BY sold_quantity DESC
      LIMIT 5
    `).all(period === 'month' ? '-1 month' : '-7 days');

    const topCustomers = db.prepare(`
      SELECT c.name, SUM(s.total_amount) as spent, COUNT(s.id) as visits
      FROM customers c
      JOIN sales s ON c.id = s.customer_id
      WHERE DATE(s.created_at) >= DATE('now', ?)
      GROUP BY c.id
      ORDER BY spent DESC
      LIMIT 5
    `).all(period === 'month' ? '-1 month' : '-7 days');

    return {
      salesSummary,
      topItems,
      topCustomers
    };
  } catch (error) {
    console.error('Reports dashboard data error:', error);
    throw error;
  }
});

ipcMain.handle('export-report', async (event, { reportType, period }) => {
  try {
    let reportData = {};
    let reportTitle = '';

    // Map reportType from frontend to backend keys
    const reportTypeMap = {
      'sales': 'sales',
      'inventory': 'inventory',
      'inventory-report': 'inventory',
      'customers': 'customers',
      'customer-report': 'customers',
      'financial': 'financial',
      'tax-report': 'tax',
      'comprehensive': 'comprehensive',
      'sales-chart': 'sales-chart'
    };

    const mappedType = reportTypeMap[reportType];
    if (!mappedType) {
      throw new Error(`Unknown report type: ${reportType}`);
    }

    // Handle known report types
    switch (mappedType) {
      case 'sales':
        reportTitle = 'Sales Report';
        reportData = {
          totalSales: db.prepare(`
            SELECT COALESCE(SUM(total_amount), 0) as total
            FROM sales
            WHERE DATE(created_at) >= DATE('now', ?)
          `).get(period === 'month' ? '-1 month' : '-7 days').total,
          totalTransactions: db.prepare(`
            SELECT COUNT(*) as count
            FROM sales
            WHERE DATE(created_at) >= DATE('now', ?)
          `).get(period === 'month' ? '-1 month' : '-7 days').count,
          sales: db.prepare(`
            SELECT s.invoice_number, s.total_amount, s.payment_method, s.created_at, c.name as customer_name
            FROM sales s
            LEFT JOIN customers c ON s.customer_id = c.id
            WHERE DATE(s.created_at) >= DATE('now', ?)
            ORDER BY s.created_at DESC
          `).all(period === 'month' ? '-1 month' : '-7 days'),
          topProducts: db.prepare(`
            SELECT p.name, SUM(si.quantity) as sold_quantity, SUM(si.total_price) as revenue
            FROM sale_items si
            JOIN products p ON si.product_id = p.id
            JOIN sales s ON si.sale_id = s.id
            WHERE DATE(s.created_at) >= DATE('now', ?)
            GROUP BY p.id
            ORDER BY sold_quantity DESC
            LIMIT 5
          `).all(period === 'month' ? '-1 month' : '-7 days'),
          paymentMethods: db.prepare(`
            SELECT payment_method, COUNT(*) as count, SUM(total_amount) as total
            FROM sales
            WHERE DATE(created_at) >= DATE('now', ?)
            GROUP BY payment_method
          `).all(period === 'month' ? '-1 month' : '-7 days')
        };
        break;

      case 'inventory':
        reportTitle = 'Inventory Report';
        reportData = {
          totalProducts: db.prepare('SELECT COUNT(*) as count FROM products').get().count,
          lowStockItems: db.prepare('SELECT COUNT(*) as count FROM products WHERE stock_quantity <= min_stock_level').get().count,
          products: db.prepare(`
            SELECT p.name, p.stock_quantity, p.min_stock_level, p.selling_price, c.name as category
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            ORDER BY p.name
          `).all()
        };
        break;

      case 'customers':
        reportTitle = 'Customer Report';
        reportData = {
          totalCustomers: db.prepare('SELECT COUNT(*) as count FROM customers').get().count,
          customers: db.prepare(`
            SELECT c.name, c.phone, c.email, COALESCE(SUM(s.total_amount), 0) as total_spent, COUNT(s.id) as visits
            FROM customers c
            LEFT JOIN sales s ON c.id = s.customer_id
            GROUP BY c.id
            ORDER BY total_spent DESC
          `).all()
        };
        break;

      case 'financial':
        reportTitle = 'Financial Report';
        // Placeholder for financial report data
        reportData = {
          totalRevenue: db.prepare('SELECT COALESCE(SUM(total_amount), 0) as amount FROM sales').get().amount,
          totalExpenses: db.prepare('SELECT COALESCE(SUM(total_amount), 0) as amount FROM purchases').get().amount,
          netProfit: 0, // Calculate as needed
          cashOnHand: db.prepare(`SELECT COALESCE(SUM(paid_amount), 0) as amount FROM sales WHERE payment_method = 'cash'`).get().amount
        };
        break;

      case 'tax':
        reportTitle = 'Tax Report';
        // Placeholder for tax report data
        reportData = {};
        break;

      case 'comprehensive':
        reportTitle = 'Comprehensive Report';
        // Placeholder for comprehensive report data
        reportData = {};
        break;

      case 'sales-chart':
        reportTitle = 'Sales Chart Report';
        // Placeholder for sales chart report data
        reportData = {};
        break;

      default:
        throw new Error(`Unknown report type: ${reportType}`);
    }

    // Generate PDF
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text(reportTitle, 14, 20);
    doc.setFontSize(12);
    doc.text(`Period: ${period === 'month' ? 'Last Month' : 'Last 7 Days'}`, 14, 35);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 45);

    let yPosition = 60;

    // Add report-specific content
    if (mappedType === 'sales') {
      doc.text(`Total Sales: KES ${Number(reportData.totalSales).toFixed(2)}`, 14, yPosition);
      yPosition += 10;
      doc.text(`Total Transactions: ${reportData.totalTransactions}`, 14, yPosition);
      yPosition += 10;

      // Top selling products
      doc.text('Top Selling Products:', 14, yPosition);
      yPosition += 10;
      reportData.topProducts.forEach((product) => {
        if (yPosition > 270) {
          doc.addPage();
          yPosition = 20;
        }
        doc.text(`${product.name}: ${product.sold_quantity} sold, KES ${Number(product.revenue).toFixed(2)}`, 14, yPosition);
        yPosition += 8;
      });
      yPosition += 10;

      // Payment methods
      doc.text('Payment Methods:', 14, yPosition);
      yPosition += 10;
      reportData.paymentMethods.forEach((pm) => {
        if (yPosition > 270) {
          doc.addPage();
          yPosition = 20;
        }
        doc.text(`${pm.payment_method}: ${pm.count} sales, KES ${Number(pm.total).toFixed(2)}`, 14, yPosition);
        yPosition += 8;
      });
      yPosition += 10;

      // Add sales table
      doc.text('Recent Sales:', 14, yPosition);
      yPosition += 10;
      reportData.sales.slice(0, 20).forEach((sale, index) => {
        if (yPosition > 270) {
          doc.addPage();
          yPosition = 20;
        }
        doc.text(`${sale.invoice_number}: KES ${Number(sale.total_amount).toFixed(2)} - ${sale.customer_name || 'Walk-in'} (${sale.payment_method})`, 14, yPosition);
        yPosition += 8;
      });
    } else if (mappedType === 'inventory') {
      doc.text(`Total Products: ${reportData.totalProducts}`, 14, yPosition);
      yPosition += 10;
      doc.text(`Low Stock Items: ${reportData.lowStockItems}`, 14, yPosition);
      yPosition += 20;

      // Add inventory table
      doc.text('Product Inventory:', 14, yPosition);
      yPosition += 10;
      reportData.products.slice(0, 25).forEach((product, index) => {
        if (yPosition > 270) {
          doc.addPage();
          yPosition = 20;
        }
        doc.text(`${product.name}: ${product.stock_quantity} units (Min: ${product.min_stock_level})`, 14, yPosition);
        yPosition += 8;
      });
    } else if (mappedType === 'customers') {
      doc.text(`Total Customers: ${reportData.totalCustomers}`, 14, yPosition);
      yPosition += 20;

      // Add customers table
      doc.text('Customer Summary:', 14, yPosition);
      yPosition += 10;
      reportData.customers.slice(0, 20).forEach((customer, index) => {
        if (yPosition > 270) {
          doc.addPage();
          yPosition = 20;
        }
        doc.text(`${customer.name}: $${Number(customer.total_spent).toFixed(2)} (${customer.visits} visits)`, 14, yPosition);
        yPosition += 8;
      });
    } else if (mappedType === 'financial') {
      doc.text(`Total Revenue: $${Number(reportData.totalRevenue).toFixed(2)}`, 14, yPosition);
      yPosition += 10;
      doc.text(`Total Expenses: $${Number(reportData.totalExpenses).toFixed(2)}`, 14, yPosition);
      yPosition += 10;
      doc.text(`Net Profit: $${Number(reportData.netProfit).toFixed(2)}`, 14, yPosition);
      yPosition += 10;
      doc.text(`Cash On Hand: $${Number(reportData.cashOnHand).toFixed(2)}`, 14, yPosition);
      yPosition += 10;
    } else {
      doc.text('Report content not available for this report type.', 14, yPosition);
      yPosition += 10;
    }

    // Save PDF to file
    const { filePath } = await dialog.showSaveDialog({
      title: `Save ${reportTitle}`,
      defaultPath: `${reportTitle.toLowerCase().replace(' ', '-')}-${Date.now()}.pdf`,
      filters: [{ name: 'PDF Files', extensions: ['pdf'] }]
    });

    if (filePath) {
      const pdfBuffer = doc.output('arraybuffer');
      fs.writeFileSync(filePath, Buffer.from(pdfBuffer));
      return { success: true, filePath };
    } else {
      return { success: false, message: 'Save cancelled' };
    }
  } catch (error) {
    console.error('Export report error:', error);
    return { success: false, message: error.message };
  }
});
ipcMain.handle('get-suppliers-data', async () => {
  try {
    const totalSuppliers = db.prepare('SELECT COUNT(*) as count FROM suppliers').get();
    const activeSuppliers = db.prepare('SELECT COUNT(*) as count FROM suppliers WHERE balance != 0').get();
    const totalPayable = db.prepare('SELECT COALESCE(SUM(ABS(balance)), 0) as amount FROM suppliers WHERE balance < 0').get();
    const totalReceivable = db.prepare('SELECT COALESCE(SUM(balance), 0) as amount FROM suppliers WHERE balance > 0').get();

    const topSuppliers = db.prepare(`
      SELECT s.*, COALESCE(COUNT(p.id), 0) as orders
      FROM suppliers s
      LEFT JOIN purchases p ON s.id = p.supplier_id
      GROUP BY s.id
      ORDER BY ABS(s.balance) DESC
      LIMIT 10
    `).all();

    return {
      summary: {
        totalSuppliers: totalSuppliers?.count || 0,
        activeSuppliers: activeSuppliers?.count || 0,
        totalPayable: totalPayable?.amount || 0,
        totalReceivable: totalReceivable?.amount || 0
      },
      topSuppliers: topSuppliers || []
    };
  } catch (error) {
    console.error('Suppliers data error:', error);
    throw error;
  }
});

// Record Sale and Update Stock
ipcMain.handle('record-sale', async (event, saleData) => {
  // saleData: { items: [{ barcode, quantity, price }], total, paid, paymentMethod, customerName, customerId, isNewCustomer }
  try {
    console.log('Record sale data:', JSON.stringify(saleData, null, 2));

    // Generate invoice number (e.g., INV-<timestamp>)
    const invoiceNumber = saleData.invoiceNumber || `INV-${Date.now()}`;

    let customerId = null;

    if (saleData.isNewCustomer && saleData.customerName) {
      console.log('Creating new customer:', saleData.customerName);
      // Insert new customer and get id
      const insertCustomer = db.prepare('INSERT INTO customers (name, created_at) VALUES (?, ?)');
      const customerResult = insertCustomer.run(saleData.customerName, new Date().toISOString());
      customerId = customerResult.lastInsertRowid;
      console.log('New customer created with ID:', customerId);
    } else if (saleData.customerId) {
      console.log('Using existing customer ID:', saleData.customerId);
      // Use existing customer id
      customerId = saleData.customerId;
    } else {
      console.log('Walk-in customer - no customer ID');
      // Walk-in customer, customerId remains null
      customerId = null;
    }

    // Validate user exists
    const userId = saleData.userId || 1; // Use provided userId or default to 1
    const user = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
    console.log('User check result:', user);
    if (!user) {
      throw new Error(`User with id=${userId} not found`);
    }

    // Insert sale
    console.log('Inserting sale with params:', {
      invoiceNumber,
      customerId,
      userId,
      total: saleData.total,
      paid: saleData.paid,
      paymentMethod: saleData.paymentMethod
    });

    // Calculate change
    let changeAmount = 0;
    if (typeof saleData.paid === 'number' && typeof saleData.total === 'number' && saleData.paid > saleData.total) {
      changeAmount = parseFloat((saleData.paid - saleData.total).toFixed(2));
    }

    const insertSale = db.prepare(`
      INSERT INTO sales (invoice_number, customer_id, user_id, total_amount, paid_amount, change_amount, payment_method, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `);
    const result = insertSale.run(
      invoiceNumber,
      customerId,
      userId, // Use actual userId
      saleData.total,
      saleData.paid,
      changeAmount,
      saleData.paymentMethod
    );
    const saleId = result.lastInsertRowid;
    console.log('Sale inserted successfully with ID:', saleId);

    // Insert sale items and update stock
    const insertSaleItem = db.prepare(`
      INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, total_price)
      VALUES (?, (SELECT id FROM products WHERE barcode = ?), ?, ?, ?)
    `);
    const updateStock = db.prepare(`
      UPDATE products SET stock_quantity = stock_quantity - ? WHERE barcode = ?
    `);

    for (const item of saleData.items) {
      // Validate product exists
      const product = db.prepare('SELECT id FROM products WHERE barcode = ?').get(item.barcode);
      if (!product) {
        throw new Error(`Product with barcode ${item.barcode} not found`);
      }
      insertSaleItem.run(saleId, item.barcode, item.quantity, item.price, item.price * item.quantity);
      updateStock.run(item.quantity, item.barcode);
    }

    // Optionally, record stock movement
    const insertStockMovement = db.prepare(`
      INSERT INTO stock_movements (product_id, quantity, movement_type, reference_type, reference_id, created_at)
      VALUES ((SELECT id FROM products WHERE barcode = ?), ?, 'out', 'sale', ?, datetime('now'))
    `);
    for (const item of saleData.items) {
      insertStockMovement.run(item.barcode, item.quantity, saleId);
    }



    return { success: true, saleId };
  } catch (error) {
    console.error('Record sale error:', error);
    return { success: false, message: error.message };
  }
});

// Finance Dashboard Data
ipcMain.handle('get-finance-data', async () => {
  try {
    const totalRevenue = db.prepare('SELECT COALESCE(SUM(total_amount), 0) as amount FROM sales').get();
    const totalExpenses = db.prepare('SELECT COALESCE(SUM(total_amount), 0) as amount FROM purchases').get();
    const cashOnHand = db.prepare(`SELECT COALESCE(SUM(paid_amount), 0) as amount FROM sales WHERE payment_method = 'cash'`).get();

    const monthlyData = db.prepare(`
      SELECT 
        strftime('%Y-%m', created_at) as month,
        SUM(total_amount) as revenue,
        COUNT(*) as transactions
      FROM sales
      WHERE created_at >= date('now', '-6 months')
      GROUP BY strftime('%Y-%m', created_at)
      ORDER BY month
    `).all();

    return {
      overview: {
        totalRevenue: totalRevenue?.amount || 0,
        totalExpenses: totalExpenses?.amount || 0,
        netProfit: (totalRevenue?.amount || 0) - (totalExpenses?.amount || 0),
        cashOnHand: cashOnHand?.amount || 0
      },
      monthlyData: monthlyData || []
    };
  } catch (error) {
    console.error('Finance data error:', error);
    throw error;
  }
});

app.whenReady().then(() => {
  try {
    console.log('[BOOT] App ready.');
    initializeDatabase();
    console.log('[BOOT] Database initialized.');
    createWindow();
    console.log('[BOOT] Startup complete.');
  } catch (e) {
    console.error('[BOOT] Startup failed:', e);
    const { dialog, app } = require('electron');
    dialog.showErrorBox('Startup Error', e.message || String(e));
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    if (db) db.close();
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});






// --- Reorder Handler: Send Email to Supplier and Restock ---
ipcMain.handle('reorder-item', async (event, { productId, restockQty }) => {
  try {
    // 1. Get product and supplier info
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
    if (!product) throw new Error('Product not found');
    const supplier = db.prepare('SELECT * FROM suppliers WHERE id = (SELECT supplier_id FROM purchases WHERE product_id = ? ORDER BY created_at DESC LIMIT 1)').get(productId)
      || db.prepare('SELECT * FROM suppliers LIMIT 1').get();
    if (!supplier) throw new Error('Supplier not found');

    // 2. Create purchase order
    const totalAmount = (product.buying_price || 100) * restockQty;
    const purchaseRes = db.prepare(
      `INSERT INTO purchases (supplier_id, user_id, total_amount, paid_amount, status, created_at)
       VALUES (?, 1, ?, 0, 'pending', datetime('now'))`
    ).run(supplier.id, totalAmount);
    const purchaseId = purchaseRes.lastInsertRowid;
    db.prepare(
      `INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_price, total_price)
       VALUES (?, ?, ?, ?, ?)`
    ).run(purchaseId, productId, restockQty, product.buying_price || 100, totalAmount);

    // 3. Update product stock
    db.prepare('UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?').run(restockQty, productId);

    // 4. Send email to supplier
    const mailOptions = {
      from: EMAIL_USER,
      to: supplier.email,
      subject: `Reorder Request: ${product.name}`,
      text: `Dear ${supplier.name},\n\nPlease supply ${restockQty} units of '${product.name}'.\n\nThank you.\nModern POS System`
    };
    let emailResult = null;
    try {
      emailResult = await mailTransport.sendMail(mailOptions);
    } catch (e) {
      emailResult = { error: e.message };
    }

    return { success: true, emailResult };
  } catch (error) {
    return { success: false, message: error.message };
  }
});

app.on('before-quit', () => {
  if (db) db.close();
});