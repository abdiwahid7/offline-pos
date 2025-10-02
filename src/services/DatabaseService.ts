class DatabaseService {
    constructor() {
        this.ensureMigrations();
    }

    async ensureMigrations() {
        // Add receipt_id to supplier_payments if it does not exist
        if (window.electronAPI) {
            try {
                await window.electronAPI.query(
                    `PRAGMA table_info(supplier_payments)`
                ).then(async (columns) => {
                    if (!columns.some((col: any) => col.name === 'receipt_id')) {
                        await window.electronAPI.query(
                            `ALTER TABLE supplier_payments ADD COLUMN receipt_id INTEGER`
                        );
                    }
                });
            } catch (e) {
                // ignore errors
            }
        }
    }
    // Update a product by barcode
    async updateProduct(product: {
        barcode: string;
        name: string;
        description: string;
        category_id: number;
        buying_price: number;
        selling_price: number;
        stock_quantity: number;
        min_stock_level: number;
        unit_of_measure: string;
    }): Promise<void> {
        await this.query(
            `UPDATE products SET name = ?, description = ?, category_id = ?, buying_price = ?, selling_price = ?, stock_quantity = ?, min_stock_level = ?, unit_of_measure = ? WHERE barcode = ?`,
            [
                product.name,
                product.description,
                product.category_id,
                product.buying_price,
                product.selling_price,
                product.stock_quantity,
                product.min_stock_level,
                product.unit_of_measure,
                product.barcode
            ]
        );
    }
    private static instance: DatabaseService;

    // Delete a supplier by id
    async deleteSupplier(id: number): Promise<void> {
        await this.query('DELETE FROM suppliers WHERE id = ?', [id]);
    }

    static getInstance(): DatabaseService {
        if (!DatabaseService.instance) {
            DatabaseService.instance = new DatabaseService();
        }
        return DatabaseService.instance;
    }

    async query(sql: string, params: any[] = []): Promise<any> {
        if (window.electronAPI) {
            // Migration: add receipt_id to supplier_payments if not exists
            if (sql.trim().toLowerCase().startsWith('insert into supplier_payments')) {
                await window.electronAPI.query(
                  `ALTER TABLE supplier_payments ADD COLUMN receipt_id INTEGER`,
                  []
                ).catch(() => {}); // ignore if already exists
            }
            return await window.electronAPI.query(sql, params);
        }
        throw new Error('Database not available');
    }

    // Dashboard stats
    async getDashboardStats() {
        try {
            // Get today's sales
            const todaySales = await this.query(`
        SELECT COALESCE(SUM(total_amount), 0) as amount, COUNT(*) as count 
        FROM sales 
        WHERE DATE(created_at) = DATE('now')
      `);

            // Get total customers
            const totalCustomers = await this.query('SELECT COUNT(*) as count FROM customers');

            // Get total products
            const totalProducts = await this.query('SELECT COUNT(*) as count FROM products');

            // Get low stock items
            const lowStockItems = await this.query(`
        SELECT COUNT(*) as count 
        FROM products 
        WHERE stock_quantity <= min_stock_level
      `);

            // Get recent sales
            const recentSales = await this.query(`
        SELECT s.*, c.name as customer_name 
        FROM sales s 
        LEFT JOIN customers c ON s.customer_id = c.id 
        ORDER BY s.created_at DESC 
        LIMIT 5
      `);

            // Get top products
            const topProducts = await this.query(`
        SELECT p.name, SUM(si.quantity) as sold_quantity, SUM(si.total_price) as revenue
        FROM sale_items si
        JOIN products p ON si.product_id = p.id
        JOIN sales s ON si.sale_id = s.id
        WHERE DATE(s.created_at) >= DATE('now', '-7 days')
        GROUP BY p.id
        ORDER BY sold_quantity DESC
        LIMIT 5
      `);

            // Get sales chart data
            const salesChart = await this.query(`
        SELECT DATE(created_at) as date, SUM(total_amount) as total
        FROM sales
        WHERE DATE(created_at) >= DATE('now', '-7 days')
        GROUP BY DATE(created_at)
        ORDER BY date
      `);

            return {
                todaySales: todaySales[0] || { amount: 0, count: 0 },
                totalCustomers: totalCustomers[0] || { count: 0 },
                totalProducts: totalProducts[0] || { count: 0 },
                lowStockItems: lowStockItems[0] || { count: 0 },
                recentSales: recentSales || [],
                topProducts: topProducts || [],
                salesChart: salesChart || []
            };
        } catch (error) {
            console.error('Error getting dashboard stats:', error);
            throw error;
        }
    }

    // Items Dashboard Data
    async getItemsData() {
        try {
            const totalProducts = await this.query('SELECT COUNT(*) as count FROM products');
            const categories = await this.query('SELECT COUNT(DISTINCT category_id) as count FROM products WHERE category_id IS NOT NULL');
            const lowStock = await this.query('SELECT COUNT(*) as count FROM products WHERE stock_quantity <= min_stock_level');
            const outOfStock = await this.query('SELECT COUNT(*) as count FROM products WHERE stock_quantity = 0');
            const totalValue = await this.query('SELECT SUM(selling_price * stock_quantity) as value FROM products');

            const categoryBreakdown = await this.query(`
        SELECT c.name, COUNT(p.id) as count, SUM(p.selling_price * p.stock_quantity) as value
        FROM categories c
        LEFT JOIN products p ON c.id = p.category_id
        GROUP BY c.id, c.name
      `);

            const lowStockItems = await this.query(`
        SELECT p.name, p.stock_quantity as current, p.min_stock_level as minimum, c.name as category
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.stock_quantity <= p.min_stock_level
        ORDER BY p.stock_quantity ASC
        LIMIT 10
      `);

            return {
                summary: {
                    totalProducts: totalProducts[0]?.count || 0,
                    productGroups: categories[0]?.count || 0,
                    lowStockItems: lowStock[0]?.count || 0,
                    outOfStock: outOfStock[0]?.count || 0,
                    totalValue: totalValue[0]?.value || 0
                },
                categories: categoryBreakdown || [],
                lowStockItems: lowStockItems || []
            };
        } catch (error) {
            console.error('Error getting items data:', error);
            throw error;
        }
    }

    // Customers Dashboard Data
    async getCustomersData() {
        try {
            const totalCustomers = await this.query('SELECT COUNT(*) as count FROM customers');
            const totalSales = await this.query('SELECT COALESCE(SUM(total_amount), 0) as amount FROM sales');

            const topCustomers = await this.query(`
        SELECT c.*, COALESCE(SUM(s.total_amount), 0) as totalSpent, COUNT(s.id) as visits
        FROM customers c
        LEFT JOIN sales s ON c.id = s.customer_id
        GROUP BY c.id
        ORDER BY totalSpent DESC
        LIMIT 10
      `);

            const recentPayments = await this.query(`
        SELECT c.name as customer, s.total_amount as amount, s.payment_method as method, s.created_at as date
        FROM sales s
        JOIN customers c ON s.customer_id = c.id
        ORDER BY s.created_at DESC
        LIMIT 5
      `);

            return {
                summary: {
                    totalCustomers: totalCustomers[0]?.count || 0,
                    totalSales: totalSales[0]?.amount || 0
                },
                topCustomers: topCustomers || [],
                recentPayments: recentPayments || []
            };
        } catch (error) {
            console.error('Error getting customers data:', error);
            throw error;
        }
    }

    // Suppliers Dashboard Data
    async getSuppliersData() {
        try {
            const totalSuppliers = await this.query('SELECT COUNT(*) as count FROM suppliers');
            const activeSuppliers = await this.query('SELECT COUNT(*) as count FROM suppliers WHERE balance != 0');
            const totalPayable = await this.query('SELECT COALESCE(SUM(ABS(balance)), 0) as amount FROM suppliers WHERE balance < 0');
            const totalReceivable = await this.query('SELECT COALESCE(SUM(balance), 0) as amount FROM suppliers WHERE balance > 0');

            const topSuppliers = await this.query(`
        SELECT s.*, COALESCE(COUNT(p.id), 0) as orders
        FROM suppliers s
        LEFT JOIN purchases p ON s.id = p.supplier_id
        GROUP BY s.id
        ORDER BY ABS(s.balance) DESC
        LIMIT 10
      `);

            return {
                summary: {
                    totalSuppliers: totalSuppliers[0]?.count || 0,
                    activeSuppliers: activeSuppliers[0]?.count || 0,
                    totalPayable: totalPayable[0]?.amount || 0,
                    totalReceivable: totalReceivable[0]?.amount || 0
                },
                topSuppliers: topSuppliers || []
            };
        } catch (error) {
            console.error('Error getting suppliers data:', error);
            throw error;
        }
    }

    // Finance Dashboard Data
    async getFinanceData() {
        try {
            const totalRevenue = await this.query('SELECT COALESCE(SUM(total_amount), 0) as amount FROM sales');
            const totalExpenses = await this.query('SELECT COALESCE(SUM(total_amount), 0) as amount FROM purchases');
            const cashOnHand = await this.query(`SELECT COALESCE(SUM(paid_amount), 0) as amount FROM sales WHERE payment_method = 'cash'`);

            const monthlyData = await this.query(`
        SELECT 
          strftime('%Y-%m', created_at) as month,
          SUM(total_amount) as revenue,
          COUNT(*) as transactions
        FROM sales
        WHERE created_at >= date('now', '-6 months')
        GROUP BY strftime('%Y-%m', created_at)
        ORDER BY month
      `);

            return {
                overview: {
                    totalRevenue: totalRevenue[0]?.amount || 0,
                    totalExpenses: totalExpenses[0]?.amount || 0,
                    netProfit: (totalRevenue[0]?.amount || 0) - (totalExpenses[0]?.amount || 0),
                    cashOnHand: cashOnHand[0]?.amount || 0
                },
                monthlyData: monthlyData || []
            };
        } catch (error) {
            console.error('Error getting finance data:', error);
            throw error;
        }
    }
}

export { DatabaseService };