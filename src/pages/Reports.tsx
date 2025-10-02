import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Calendar,
  Download,
  Filter,
  TrendingUp,
  Users,
  Package,
  DollarSign,
  FileText,
  Printer
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface ProductData {
  name: string;
  sold: number;
  revenue: number;
}

interface PaymentMethodData {
  payment_method: string;
  total: number;
}

interface SalesTrendData {
  date: string;
  total: number;
}

interface ReportData {
  totalSales: number;
  totalTransactions: number;
  averageSale: number;
  dailyAverage: number;
  salesTrend: SalesTrendData[];
  topProducts: ProductData[];
  paymentMethods: PaymentMethodData[];
}

const Reports: React.FC = () => {
  const [activeTab, setActiveTab] = useState('sales');
  const [dateRange, setDateRange] = useState('7days');
  const [reportData, setReportData] = useState<ReportData | null>(null);

  const loadReportData = React.useCallback(async () => {
    try {
      if (window.electronAPI?.invoke) {
        const data = await window.electronAPI.invoke('get-reports-dashboard-data', { period: dateRange });
        // Map backend data to expected structure for this component
        setReportData({
          totalSales: data.totalSales || 0,
          totalTransactions: data.totalTransactions || 0,
          averageSale: data.averageSale || 0,
          dailyAverage: data.dailyAverage || 0,
          salesTrend: data.salesTrend || [],
          topProducts: data.topProducts || [],
          paymentMethods: data.paymentMethods || [],
        });
      }
    } catch {
      setReportData(null);
    }
  }, [dateRange]);

  useEffect(() => {
    loadReportData();
  }, [activeTab, dateRange, loadReportData]);

  const handleExportReport = (type: string) => {
    alert(`Exporting ${type} report...`);
  };

  const handlePrintReport = () => {
    window.print();
  };

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-3xl font-bold text-gray-900">Reports & Analytics</h1>
          <div className="flex space-x-2">
            <button
              onClick={handlePrintReport}
              className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors flex items-center"
            >
              <Printer className="mr-2" size={20} />
              Print
            </button>
            <button
              onClick={() => handleExportReport('comprehensive')}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
            >
              <Download className="mr-2" size={20} />
              Export
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 mb-4">
          {[
            { id: 'sales', label: 'Sales Reports', icon: BarChart3 },
            { id: 'inventory', label: 'Inventory', icon: Package },
            { id: 'customers', label: 'Customers', icon: Users },
            { id: 'financial', label: 'Financial', icon: DollarSign },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              <tab.icon className="mr-2" size={16} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Date Range Filter */}
        <div className="flex items-center space-x-4 mb-6">
          <div className="flex items-center">
            <Calendar className="text-gray-400 mr-2" size={20} />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="7days">Last 7 Days</option>
              <option value="month">This Month</option>
              <option value="today">Today</option>
            </select>
          </div>
        </div>
      </div>

      {/* Report Content */}
      {activeTab === 'sales' && reportData && (
        <div className="space-y-6">
          {/* Sales Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-blue-100 p-3 rounded-full">
                  <DollarSign className="text-blue-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Sales</p>
                  <p className="text-2xl font-bold text-gray-900">
                    ${Number(reportData.totalSales).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-green-100 p-3 rounded-full">
                  <FileText className="text-green-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Transactions</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {Number(reportData.totalTransactions).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-purple-100 p-3 rounded-full">
                  <TrendingUp className="text-purple-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Average Sale</p>
                  <p className="text-2xl font-bold text-gray-900">
                    ${Number(reportData.averageSale).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-orange-100 p-3 rounded-full">
                  <Calendar className="text-orange-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Daily Average</p>
                  <p className="text-2xl font-bold text-gray-900">
                    ${Number(reportData.dailyAverage).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Sales Chart */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Sales Trend</h2>
              <button
                onClick={() => handleExportReport('sales-chart')}
                className="text-blue-600 hover:text-blue-800 text-sm flex items-center"
              >
                <Download size={16} className="mr-1" />
                Export Chart
              </button>
            </div>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reportData.salesTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip formatter={(value, name) => [name === 'total' ? `$${value}` : value, name === 'total' ? 'Sales' : name]} />
                  <Bar dataKey="total" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Products */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Top Selling Products</h2>
              <div className="space-y-4">
                {reportData.topProducts.map((product: ProductData, index: number) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Package className="text-blue-600" size={20} />
                      </div>
                      <div className="ml-3">
                        <p className="font-medium text-gray-900">{product.name}</p>
                        <p className="text-sm text-gray-500">{product.sold} sold</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">${Number(product.revenue).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Payment Methods</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={reportData.paymentMethods}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="total"
                      label={(entry) => `${entry.payment_method}: $${Number(entry.total).toLocaleString()}`}
                    >
                      {reportData.paymentMethods.map((_, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`$${value}`, 'Amount']} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Inventory Reports */}
      {activeTab === 'inventory' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <Package className="mx-auto text-blue-600 mb-4" size={48} />
            <h3 className="font-semibold text-gray-900 mb-2">Stock Levels</h3>
            <p className="text-gray-600">Current inventory status and stock levels</p>
            <button
              onClick={() => handleExportReport('stock-levels')}
              className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
            >
              Generate Report
            </button>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <TrendingUp className="mx-auto text-green-600 mb-4" size={48} />
            <h3 className="font-semibold text-gray-900 mb-2">Reorder Report</h3>
            <p className="text-gray-600">Items that need to be reordered</p>
            <button
              onClick={() => handleExportReport('reorder')}
              className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
            >
              Generate Report
            </button>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <Filter className="mx-auto text-purple-600 mb-4" size={48} />
            <h3 className="font-semibold text-gray-900 mb-2">Item Movements</h3>
            <p className="text-gray-600">Stock movements and transformations</p>
            <button
              onClick={() => handleExportReport('movements')}
              className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
            >
              Generate Report
            </button>
          </div>
        </div>
      )}

      {/* Customer Reports */}
      {activeTab === 'customers' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <Users className="mx-auto text-blue-600 mb-4" size={48} />
            <h3 className="font-semibold text-gray-900 mb-2">Customer List</h3>
            <p className="text-gray-600">Complete list of customers and their details</p>
            <button
              onClick={() => handleExportReport('customer-list')}
              className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
            >
              Generate Report
            </button>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <TrendingUp className="mx-auto text-green-600 mb-4" size={48} />
            <h3 className="font-semibold text-gray-900 mb-2">Customer Analysis</h3>
            <p className="text-gray-600">Customer purchase patterns and analysis</p>
            <button
              onClick={() => handleExportReport('customer-analysis')}
              className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
            >
              Generate Report
            </button>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <FileText className="mx-auto text-purple-600 mb-4" size={48} />
            <h3 className="font-semibold text-gray-900 mb-2">Loyalty Program</h3>
            <p className="text-gray-600">Loyalty points and rewards analysis</p>
            <button
              onClick={() => handleExportReport('loyalty')}
              className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
            >
              Generate Report
            </button>
          </div>
        </div>
      )}

      {/* Financial Reports */}
      {activeTab === 'financial' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <DollarSign className="mx-auto text-blue-600 mb-4" size={48} />
            <h3 className="font-semibold text-gray-900 mb-2">Profit & Loss</h3>
            <p className="text-gray-600">Profit and loss analysis</p>
            <button
              onClick={() => handleExportReport('profit-loss')}
              className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
            >
              Generate Report
            </button>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <BarChart3 className="mx-auto text-green-600 mb-4" size={48} />
            <h3 className="font-semibold text-gray-900 mb-2">Balance Sheet</h3>
            <p className="text-gray-600">Financial position and balance sheet</p>
            <button
              onClick={() => handleExportReport('balance-sheet')}
              className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
            >
              Generate Report
            </button>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <FileText className="mx-auto text-purple-600 mb-4" size={48} />
            <h3 className="font-semibold text-gray-900 mb-2">Tax Reports</h3>
            <p className="text-gray-600">Tax calculations and summaries</p>
            <button
              onClick={() => handleExportReport('tax-report')}
              className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
            >
              Generate Report
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
