import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  TrendingUp,
  Users,
  Package,
  AlertTriangle,
  ShoppingCart,
  Calendar,
  BarChart3,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface RecentSale {
  id: number;
  invoice_number: string;
  total_amount: number;
  customer_name: string;
  created_at: string;
}

interface TopProduct {
  name: string;
  sold_quantity: number;
  revenue: number;
}

interface SalesChartEntry {
  date: string;
  total: number;
}

interface DashboardStats {
  todaySales: { amount: number; count: number };
  totalCustomers: { count: number };
  totalProducts: { count: number };
  lowStockItems: { count: number };
  recentSales: RecentSale[];
  topProducts: TopProduct[];
  salesChart: SalesChartEntry[];
}

const Dashboard: React.FC = () => {
  const [dateTime, setDateTime] = useState(new Date());
  const navigate = useNavigate();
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
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
    // Listen for dashboard-refresh event
    const refreshHandler = () => loadDashboardData();
    window.addEventListener("dashboard-refresh", refreshHandler);
    return () => {
      window.removeEventListener("dashboard-refresh", refreshHandler);
    };
  }, []);

  const loadDashboardData = async () => {
    try {
      if (window.electronAPI) {
        const data = await window.electronAPI.getDashboardStats();
        setStats(data);
      } else {
        // Mock data for development
        setStats({
          todaySales: { amount: 1250.75, count: 23 },
          totalCustomers: { count: 156 },
          totalProducts: { count: 342 },
          lowStockItems: { count: 8 },
          recentSales: [
            {
              id: 1,
              invoice_number: "INV-001",
              total_amount: 45.99,
              customer_name: "John Doe",
              created_at: new Date().toISOString(),
            },
            {
              id: 2,
              invoice_number: "INV-002",
              total_amount: 123.5,
              customer_name: "Jane Smith",
              created_at: new Date().toISOString(),
            },
          ],
          topProducts: [
            { name: "Coffee Beans", sold_quantity: 25, revenue: 399.75 },
            { name: "Smartphone", sold_quantity: 3, revenue: 899.97 },
          ],
          salesChart: [
            { date: "2024-01-01", total: 1200 },
            { date: "2024-01-02", total: 1400 },
            { date: "2024-01-03", total: 1100 },
            { date: "2024-01-04", total: 1600 },
            { date: "2024-01-05", total: 1350 },
            { date: "2024-01-06", total: 1800 },
            { date: "2024-01-07", total: 1250 },
          ],
        });
      }
    } catch (error) {
      console.error("Error loading dashboard data:", error);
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

  if (!stats) {
    return (
      <div className="p-6 flex items-center justify-center h-full">
        <div className="text-center">
          <AlertTriangle className="mx-auto text-red-500 mb-4" size={48} />
          <h2 className="text-xl font-semibold text-gray-900">
            Error Loading Dashboard
          </h2>
          <p className="text-gray-600">Please try refreshing the page.</p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: "Today's Sales",
      value: stats.todaySales.amount.toFixed(2),
      subtitle: `${stats.todaySales.count} transactions`,
      icon: () => (
        <span role="img" aria-label="money-bag">
          💰
        </span>
      ),
      color: "bg-green-500",
      trend: "+12.3%",
    },
    {
      title: "Total Customers",
      value: stats.totalCustomers.count.toString(),
      subtitle: "Active customers",
      icon: Users,
      color: "bg-blue-500",
      trend: "+5.4%",
    },
    {
      title: "Total Products",
      value: stats.totalProducts.count.toString(),
      subtitle: "In inventory",
      icon: Package,
      color: "bg-purple-500",
      trend: "+2.1%",
    },
    {
      title: "Low Stock Alerts",
      value: stats.lowStockItems.count.toString(),
      subtitle: "Need restocking",
      icon: AlertTriangle,
      color: "bg-red-500",
      trend: "-1.2%",
    },
  ];

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">
            Welcome back! Here's what's happening at your store today.
          </p>
        </div>
        <div className="flex flex-col md:items-end">
          <div className="text-sm text-gray-500">Current Date</div>
          <div className="font-semibold text-gray-900">{dateStr}</div>
          <div className="text-sm text-gray-500">Current Time</div>
          <div className="font-mono font-semibold text-gray-900">{timeStr}</div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((card, index) => (
          <div key={index} className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">
                  {card.title}
                </p>
                <p className="text-2xl font-bold text-gray-900">{card.value}</p>
                <p className="text-sm text-gray-500">{card.subtitle}</p>
              </div>
              {card.icon && (
                <div className={`${card.color} p-3 rounded-full`}>
                  <card.icon className="text-white" size={24} />
                </div>
              )}
            </div>
            <div className="mt-4 flex items-center">
              <TrendingUp className="text-green-500 mr-1" size={16} />
              <span className="text-sm text-green-500">{card.trend}</span>
              <span className="text-sm text-gray-500 ml-1">vs last week</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Sales Trend</h2>
            <BarChart3 className="text-gray-400" size={20} />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.salesChart}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value) => [value, "Sales"]} />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.1}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Top Products (7 days)
          </h2>
          <div className="space-y-4">
            {stats.topProducts.map((product, index) => (
              <div key={index} className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">{product.name}</p>
                  <p className="text-sm text-gray-500">
                    {product.sold_quantity} sold
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-900">
                    {product.revenue.toFixed(2)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Sales */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">
              Recent Sales
            </h2>
            <ShoppingCart className="text-gray-400" size={20} />
          </div>
          <div className="space-y-4">
            {stats.recentSales.map((sale) => (
              <div
                key={sale.id}
                className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
              >
                <div>
                  <p className="font-medium text-gray-900">
                    {sale.invoice_number}
                  </p>
                  <p className="text-sm text-gray-500">
                    {sale.customer_name || "Walk-in Customer"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-900">
                    KSH{sale.total_amount.toFixed(2)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(sale.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <button
              className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              onClick={() => navigate("/pos")}
            >
              <ShoppingCart className="text-blue-500 mr-2" size={20} />
              <span className="text-sm font-medium">New Sale</span>
            </button>
            <button
              className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              onClick={() => navigate("/products")}
            >
              <Package className="text-green-500 mr-2" size={20} />
              <span className="text-sm font-medium">Add Product</span>
            </button>
            <button
              className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              onClick={() => navigate("/customers")}
            >
              <Users className="text-purple-500 mr-2" size={20} />
              <span className="text-sm font-medium">Add Customer</span>
            </button>
            <button
              className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              onClick={() => navigate("/reports")}
            >
              <Calendar className="text-orange-500 mr-2" size={20} />
              <span className="text-sm font-medium">View Reports</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
