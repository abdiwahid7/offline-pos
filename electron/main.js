
// ...after db is initialized (const db = new Database(...))...

ipcMain.handle('get-reports-dashboard-data', async (event, { period }) => {
  try {
    // Date filter logic
    let dateFilter = "DATE(created_at) = DATE('now')";
    if (period === 'week') dateFilter = "DATE(created_at) >= DATE('now', '-7 days')";
    if (period === 'month') dateFilter = "strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')";

    // Total sales, transactions, average sale
    const salesStats = db.prepare(`
      SELECT 
        COALESCE(SUM(total_amount), 0) as totalSales,
        COUNT(*) as totalTransactions,
        COALESCE(AVG(total_amount), 0) as averageSale
      FROM sales
      WHERE ${dateFilter}
    `).get();

    // Daily average for the period
    const dailyAvg = db.prepare(`
      SELECT COALESCE(AVG(daily_total), 0) as dailyAverage
      FROM (
        SELECT DATE(created_at) as day, SUM(total_amount) as daily_total
        FROM sales
        WHERE ${dateFilter}
        GROUP BY day
      )
    `).get();

    // Sales trend for the period
    const salesTrend = db.prepare(`
      SELECT DATE(created_at) as date, SUM(total_amount) as total
      FROM sales
      WHERE ${dateFilter}
      GROUP BY DATE(created_at)
      ORDER BY date
    `).all();

    // Top selling products
    const topProducts = db.prepare(`
      SELECT p.name, SUM(si.quantity) as sold, SUM(si.total_price) as revenue
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      JOIN sales s ON si.sale_id = s.id
      WHERE ${dateFilter}
      GROUP BY p.id
      ORDER BY sold DESC
      LIMIT 5
    `).all();

    // Payment methods breakdown
    const paymentMethods = db.prepare(`
      SELECT payment_method, COUNT(*) as count, SUM(total_amount) as total
      FROM sales
      WHERE ${dateFilter}
      GROUP BY payment_method
    `).all();

    return {
      totalSales: salesStats.totalSales,
      totalTransactions: salesStats.totalTransactions,
      averageSale: salesStats.averageSale,
      dailyAverage: dailyAvg.dailyAverage,
      salesTrend,
      topProducts,
      paymentMethods
    };
  } catch (error) {
    console.error('Error in get-reports-dashboard-data:', error);
    return {
      totalSales: 0,
      totalTransactions: 0,
      averageSale: 0,
      dailyAverage: 0,
      salesTrend: [],
      topProducts: [],
      paymentMethods: []
    };
  }
});
// --- Register send-invoice-email handler before app events ---
const jsPDF = require('jspdf').jsPDF;
ipcMain.handle('send-invoice-email', async (event, invoice) => {
  try {
    // Generate PDF invoice using jsPDF
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('Invoice', 14, 20);
    doc.setFontSize(12);
    doc.text(`Invoice Number: ${invoice.invoiceNumber}`, 14, 35);
    doc.text(`Customer: ${invoice.customerName}`, 14, 45);
    doc.text(`Date: ${invoice.date}`, 14, 55);
    doc.text(`Due Date: ${invoice.dueDate}`, 14, 65);
    doc.text(`Amount: $${invoice.amount.toFixed(2)}`, 14, 75);
    doc.text(`Paid: $${invoice.paidAmount.toFixed(2)}`, 14, 85);
    doc.text(`Status: ${invoice.status}`, 14, 95);
    doc.text(`Payment Method: ${invoice.paymentMethod || 'N/A'}`, 14, 105);
    doc.text(`Items: ${invoice.items}`, 14, 115);
    const pdfBuffer = doc.output('arraybuffer');

    // Compose email with PDF attachment
    const mailOptions = {
      from: EMAIL_USER,
      to: invoice.customerEmail || EMAIL_USER, // fallback to sender if no email
      subject: `Invoice ${invoice.invoiceNumber}`,
      text: `Dear ${invoice.customerName},\n\nPlease find your invoice attached as a PDF.\n\nThank you for your business.\nModern POS System`,
      attachments: [
        {
          filename: `${invoice.invoiceNumber}.pdf`,
          content: Buffer.from(pdfBuffer),
          contentType: 'application/pdf'
        }
      ]
    };
    const result = await mailTransport.sendMail(mailOptions);
    return { success: true, result };
  } catch (error) {
    return { success: false, message: error.message };
  }
});
// IPC handler to delete a customer by ID
ipcMain.handle('delete-customer', async (event, customerId) => {
  try {
    db.prepare('DELETE FROM customers WHERE id = ?').run(customerId);
    return { success: true };
  } catch (error) {
    console.error('Error deleting customer:', error);
    return { success: false, error: error.message };
  }
});
// Save PDF buffer to disk
ipcMain.handle('save-supplier-pdf', async (event, { buffer, defaultPath }) => {
  try {
    const { filePath } = await dialog.showSaveDialog({
      title: 'Save Supplier Statement PDF',
      defaultPath: defaultPath || 'supplier-statement.pdf',
      filters: [{ name: 'PDF Files', extensions: ['pdf'] }]
    });
    if (filePath) {
      fs.writeFileSync(filePath, Buffer.from(buffer));
      return { success: true, filePath };
    } else {
      return { success: false, message: 'Save cancelled' };
    }
  } catch (error) {
    return { success: false, message: error.message };
  }
});
// This file has been renamed to main.cjs for CommonJS compatibility.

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
const { app, BrowserWindow, Menu, ipcMain, dialog } = require('electron');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const { printReceipt } = require('./escpos-printer.js');
const { v4: uuidv4 } = require('uuid');
const isDev = process.env.NODE_ENV === 'development';

// __filename and __dirname for CommonJS
const __filename = __filename || path.resolve(__dirname, 'main.js');
const __dirname = __dirname || path.dirname(__filename);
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
  const dbPath = path.join(__dirname, '..', 'data', 'pos.db');
  // Create data directory if it doesn't exist
  const dataDir = path.dirname(dbPath);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  // Create tables
  createTables();
  // Insert sample data if tables are empty
  insertSampleData();
}

function createTables() {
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
  // Add payment_method column to customer_payments if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(customer_payments)").all();
    const hasPaymentMethod = columns.some(col => col.name === 'payment_method');
    if (!hasPaymentMethod) {
      db.prepare('ALTER TABLE customer_payments ADD COLUMN payment_method TEXT').run();
      console.log('Added payment_method column to customer_payments');
    }
  } catch (e) {
    console.error('Error ensuring payment_method column in customer_payments:', e);
  }
  // Add reference_number column to customer_payments if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(customer_payments)").all();
    const hasReferenceNumber = columns.some(col => col.name === 'reference_number');
    if (!hasReferenceNumber) {
      db.prepare('ALTER TABLE customer_payments ADD COLUMN reference_number TEXT').run();
      console.log('Added reference_number column to customer_payments');
    }
  } catch (e) {
    console.error('Error ensuring reference_number column in customer_payments:', e);
  }
  // Add reason column to customer_cash_payments if not exists (migration)
  try {
    const columns = db.prepare("PRAGMA table_info(customer_cash_payments)").all();
    const hasReason = columns.some(col => col.name === 'reason');
    if (!hasReason) {
      db.prepare('ALTER TABLE customer_cash_payments ADD COLUMN reason TEXT').run();
      console.log('Added reason column to customer_cash_payments');
    }
  } catch (e) {
    console.error('Error ensuring reason column in customer_cash_payments:', e);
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
      amount REAL NOT NULL,
      payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      reference TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplier_id) REFERENCES suppliers (id)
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
      reason TEXT,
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
      reference TEXT,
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
}
// Add supplier_id to products if not exists (migration)
try {
  db.prepare('ALTER TABLE products ADD COLUMN supplier_id INTEGER').run();
} catch (e) {
  // Ignore if already exists
}
// Add code column to categories if not exists (migration)
try {
  db.prepare('ALTER TABLE categories ADD COLUMN code TEXT').run();
} catch (e) {
  // Ignore if already exists
}

function insertSampleData() {
  // Insert default admin user if users table is empty
  try {
    const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
    if (userCount.count === 0) {
      db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run('admin', 'admin123', 'admin');
      console.log('Inserted default admin user');
    }
  } catch (e) {
    console.error('Error inserting default user:', e);
  }

  // Do not insert any other sample/demo data. Only create tables if needed.
}

// Ensure default user exists (call this after database initialization)
function ensureDefaultUser() {
  try {
    const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
    if (userCount.count === 0) {
      db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run('admin', 'admin123', 'admin');
      console.log('Ensured default admin user exists');
    }
  } catch (e) {
    console.error('Error ensuring default user:', e);
  }
}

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
    // Always open DevTools for debugging, even in production
    mainWindow.webContents.openDevTools();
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
    throw error;
  }
});

// General settings (language, date format)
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

// Password update
ipcMain.handle('update-user-password', async (event, { username, currentPassword, newPassword }) => {
  const user = db.prepare('SELECT * FROM users WHERE username = ? AND password = ?').get(username, currentPassword);
  if (!user) return { success: false, message: 'Current password is incorrect.' };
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
  const systemPrintersRaw = await mainWindow.webContents.getPrintersAsync();
  const systemPrinters = systemPrintersRaw.map(p => ({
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

// Suppliers Dashboard Data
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
      const insertCustomer = db.prepare('INSERT INTO customers (name, created_at) VALUES (?, datetime("now"))');
      const customerResult = insertCustomer.run(saleData.customerName);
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

    // Validate user with id=1 exists
    const user = db.prepare('SELECT id FROM users WHERE id = 1').get();
    console.log('User check result:', user);
    if (!user) {
      throw new Error('User with id=1 not found');
    }

    // Insert sale
    console.log('Inserting sale with params:', {
      invoiceNumber,
      customerId,
      userId: 1,
      total: saleData.total,
      paid: saleData.paid,
      paymentMethod: saleData.paymentMethod
    });

    const insertSale = db.prepare(`
      INSERT INTO sales (invoice_number, customer_id, user_id, total_amount, paid_amount, payment_method, created_at)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    `);
    const result = insertSale.run(
      invoiceNumber,
      customerId,
      1, // user_id
      saleData.total,
      saleData.paid,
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
  initializeDatabase();
  ensureDefaultUser();
  createWindow();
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


// --- Reorder Handler: Send Email/SMS to Supplier and Restock ---
const nodemailer = require('nodemailer');
// Twilio removed for safety

// Configure these with your real credentials
const EMAIL_USER = process.env.EMAIL_USER || 'your_email@gmail.com';
const EMAIL_PASS = process.env.EMAIL_PASS || 'your_email_password';

const mailTransport = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: EMAIL_USER, pass: EMAIL_PASS }
});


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

    // SMS sending removed for safety
    return { success: true, emailResult };
  } catch (error) {
    return { success: false, message: error.message };
  }
});

app.on('before-quit', () => {
  if (db) db.close();
});