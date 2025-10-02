import React, { useState, useEffect } from "react";
import {
  Package,
  Plus,
  AlertTriangle,
  DollarSign,
  BarChart3,
  ShoppingCart,
  Layers,
  Scale,
} from "lucide-react";
// ...imports moved to the very top, only once...

// Interfaces for items dashboard data
interface ItemCategory {
  name: string;
  count: number;
}

interface LowStockItem {
  id: number;
  name: string;
  category: string;
  current: number;
  minimum: number;
}

interface TopProduct {
  id: number;
  name: string;
  sold: number;
  revenue: number;
}

interface StockMovementEntry {
  date: string;
  purchases: number;
  sales: number;
  adjustments: number;
}

interface ItemsSummary {
  totalProducts: number;
  productGroups: number;
  lowStockItems: number;
  outOfStock: number;
  totalValue: number;
}

interface PriceAnalysis {
  averageMargin: number;
  highestMargin: number;
  lowestMargin: number;
  totalBuyingValue: number;
  totalSellingValue: number;
}

interface ItemsDashboardData {
  summary: ItemsSummary;
  stockMovement: StockMovementEntry[];
  categories: ItemCategory[];
  lowStockItems: LowStockItem[];
  topProducts: TopProduct[];
  priceAnalysis: PriceAnalysis;
}

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const ItemsDashboard: React.FC = () => {
  const [dateTime, setDateTime] = useState(new Date());
  useEffect(() => {
    const interval = setInterval(() => setDateTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);
  const dateStr = dateTime.toLocaleDateString("en-KE", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const timeStr = dateTime.toLocaleTimeString("en-KE", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  // Removed unused searchTerm and setSearchTerm
  const handleReorder = async (item: LowStockItem) => {
    try {
      const restockQty = Math.max(item.minimum * 2, 10); // Example logic
      // Call new backend handler
      const result = await window.electronAPI.invoke("reorder-item", {
        productId: item.id,
        restockQty,
      });
      if (result.success) {
        alert(
          `Reorder sent!\nEmail: ${
            result.emailResult?.messageId || result.emailResult?.error || "N/A"
          }\nSMS: ${result.smsResult?.sid || result.smsResult?.error || "N/A"}`
        );
        loadItemsData();
      } else {
        alert("Reorder failed: " + result.message);
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      alert("Reorder failed: " + errorMsg);
    }
  };
  const [itemsData, setItemsData] = useState<ItemsDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadItemsData();
    // Listen for items-refresh event to reload data after sale
    const handler = () => loadItemsData();
    window.addEventListener("items-refresh", handler);
    return () => window.removeEventListener("items-refresh", handler);
  }, []);

  const loadItemsData = async () => {
    try {
      setLoading(true);
      if (window.electronAPI) {
        const data = await window.electronAPI.getItemsData();
        setItemsData(data);
      }
    } catch (error) {
      console.error("Error loading items data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444"];

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Items Dashboard</h1>
          <p className="text-gray-600 mt-1">
            Product and inventory management overview
          </p>
        </div>
        <div className="flex flex-col md:items-end">
          <div className="text-sm text-gray-500">Current Date</div>
          <div className="font-semibold text-gray-900">{dateStr}</div>
          <div className="text-sm text-gray-500">Current Time</div>
          <div className="font-mono font-semibold text-gray-900">{timeStr}</div>
        </div>
      </div>

      {itemsData && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-blue-100 p-3 rounded-full">
                  <Package className="text-blue-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Total Products
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {itemsData.summary.totalProducts}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-green-100 p-3 rounded-full">
                  <Layers className="text-green-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Product Groups
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {itemsData.summary.productGroups}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-yellow-100 p-3 rounded-full">
                  <AlertTriangle className="text-yellow-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Low Stock</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {itemsData.summary.lowStockItems}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-red-100 p-3 rounded-full">
                  <Package className="text-red-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Out of Stock
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {itemsData.summary.outOfStock}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-purple-100 p-3 rounded-full">
                  <DollarSign className="text-purple-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Total Value
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    ${itemsData.summary.totalValue.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Charts and Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Stock Movement Chart */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Stock Movement Trends
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={itemsData.stockMovement}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="purchases" fill="#10b981" name="Purchases" />
                    <Bar dataKey="sales" fill="#3b82f6" name="Sales" />
                    <Bar
                      dataKey="adjustments"
                      fill="#f59e0b"
                      name="Adjustments"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category Distribution */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Product Categories
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={itemsData.categories}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="count"
                      label={(entry) => `${entry.name}: ${entry.count}`}
                    >
                      {itemsData.categories.map(
                        (_entry: ItemCategory, index: number) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        )
                      )}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Detailed Information */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* Low Stock Alerts */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Low Stock Alerts
                </h3>
                <AlertTriangle className="text-red-500" size={20} />
              </div>
              <div className="space-y-3">
                {itemsData.lowStockItems.map(
                  (item: LowStockItem, index: number) => (
                    <div
                      key={index}
                      className="p-3 bg-red-50 border border-red-200 rounded-lg"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-gray-900">
                            {item.name}
                          </p>
                          <p className="text-sm text-gray-600">
                            {item.category}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-red-600">
                            Current: {item.current}
                          </p>
                          <p className="text-xs text-gray-500">
                            Min: {item.minimum}
                          </p>
                          <button
                            className="mt-2 px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition-colors"
                            onClick={() => handleReorder(item)}
                          >
                            Reorder
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Top Selling Products */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Top Selling Products
              </h3>
              <div className="space-y-3">
                {itemsData.topProducts.map(
                  (product: TopProduct, index: number) => (
                    <div
                      key={index}
                      className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-gray-900">
                          {product.name}
                        </p>
                        <p className="text-sm text-gray-600">
                          {product.sold} sold
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">
                          ${product.revenue.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Price Analysis */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Price Analysis
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Average Margin</span>
                  <span className="font-semibold text-green-600">
                    {itemsData.priceAnalysis.averageMargin}%
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Highest Margin</span>
                  <span className="font-semibold text-green-600">
                    {itemsData.priceAnalysis.highestMargin}%
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Lowest Margin</span>
                  <span className="font-semibold text-red-600">
                    {itemsData.priceAnalysis.lowestMargin}%
                  </span>
                </div>
                <div className="border-t pt-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-gray-600">Total Buying Value</span>
                    <span className="font-semibold">
                      ${itemsData.priceAnalysis.totalBuyingValue.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Total Selling Value</span>
                    <span className="font-semibold">
                      ${itemsData.priceAnalysis.totalSellingValue.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Quick Actions
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center">
                <Plus className="mx-auto text-blue-500 mb-2" size={24} />
                <p className="font-medium text-gray-900">Add Product</p>
              </button>
              <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center">
                <ShoppingCart
                  className="mx-auto text-green-500 mb-2"
                  size={24}
                />
                <p className="font-medium text-gray-900">Quick Purchase</p>
              </button>
              <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center">
                <BarChart3 className="mx-auto text-purple-500 mb-2" size={24} />
                <p className="font-medium text-gray-900">Stock Report</p>
              </button>
              <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center">
                <Scale className="mx-auto text-orange-500 mb-2" size={24} />
                <p className="font-medium text-gray-900">Adjust Stock</p>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ItemsDashboard;
