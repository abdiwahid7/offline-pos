import React, { useState, useEffect } from "react";
import {
  BarChart3,
  FileText,
  TrendingUp,
  Package,
  Calendar,
  Download,
  Printer,
  Filter,
  Users,
  Package,
  CreditCard,
  AlertTriangle,
  Trash2,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const ReportsDashboard: React.FC = () => {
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
  const [reportsData, setReportsData] = useState<any>(null);
  const [selectedPeriod, setSelectedPeriod] = useState("7days");

  useEffect(() => {
    async function loadReportsData() {
      try {
        // Fetch all report data from backend using window.electronAPI
        const data = await window.electronAPI.invoke(
          "get-reports-dashboard-data",
          { period: selectedPeriod }
        );
        setReportsData(data);
      } catch (err) {
        setReportsData(null);
      }
    }
    loadReportsData();
  }, [selectedPeriod]);

  const handleExportReport = (reportType: string) => {
    alert(`Exporting ${reportType} report...`);
  };

  const handlePrintReport = (reportType: string) => {
    alert(`Printing ${reportType} report...`);
  };

  const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Reports Dashboard
          </h1>
          <p className="text-gray-600 mt-1">
            Comprehensive business analytics and reporting
          </p>
        </div>
        <div className="flex flex-col md:items-end">
          <div className="text-sm text-gray-500">Current Date</div>
          <div className="font-semibold text-gray-900">{dateStr}</div>
          <div className="text-sm text-gray-500">Current Time</div>
          <div className="font-mono font-semibold text-gray-900">{timeStr}</div>
        </div>
        <div className="flex space-x-2 mt-4 md:mt-0">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="today">Today</option>
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
            <option value="90days">Last 90 Days</option>
          </select>
          <button
            onClick={() => handlePrintReport("comprehensive")}
            className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors flex items-center"
          >
            <Printer className="mr-2" size={20} />
            Print
          </button>
          <button
            onClick={() => handleExportReport("comprehensive")}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
          >
            <Download className="mr-2" size={20} />
            Export All
          </button>
        </div>
      </div>

      {reportsData && (
        <>
          {/* Sales Performance Summary */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-green-100 p-3 rounded-full">
                  <Package className="text-green-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Total Sales
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    KES {reportsData.salesPerformance.totalSales.toFixed(2)}
                  </p>
                  <div className="flex items-center text-sm text-green-600">
                    <TrendingUp size={14} className="mr-1" />+
                    {reportsData.salesPerformance.growthRate}%
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-blue-100 p-3 rounded-full">
                  <FileText className="text-blue-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Transactions
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {reportsData.salesPerformance.totalTransactions}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-purple-100 p-3 rounded-full">
                  <BarChart3 className="text-purple-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Avg Transaction
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    KES{" "}
                    {reportsData.salesPerformance.averageTransaction.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-yellow-100 p-3 rounded-full">
                  <Calendar className="text-yellow-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Period</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {selectedPeriod}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Daily Sales Chart */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">
                  Cash vs Credit Sales
                </h2>
                <button
                  onClick={() => handleExportReport("daily-sales")}
                  className="text-blue-600 hover:text-blue-800 text-sm flex items-center"
                >
                  <Download size={16} className="mr-1" />
                  Export
                </button>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={reportsData.dailySales}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip formatter={(value) => [`KES ${value}`, ""]} />
                    <Bar dataKey="cash" fill="#10b981" name="Cash Sales" />
                    <Bar dataKey="credit" fill="#3b82f6" name="Credit Sales" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Inventory Transactions */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">
                  Inventory Transactions
                </h2>
                <button
                  onClick={() => handleExportReport("inventory")}
                  className="text-blue-600 hover:text-blue-800 text-sm flex items-center"
                >
                  <Download size={16} className="mr-1" />
                  Export
                </button>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={reportsData.inventoryTransactions}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="quantity"
                      label={(entry) => `${entry.type}: ${entry.quantity}`}
                    >
                      {reportsData.inventoryTransactions.map(
                        (entry: any, index: number) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        )
                      )}
                    </Pie>
                    <Tooltip formatter={(value) => [value, "Quantity"]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Detailed Reports */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Sales by Item */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Sales by Item
                </h3>
                <Package className="text-gray-400" size={20} />
              </div>
              <div className="space-y-3">
                {reportsData.salesByItem.map((item: any, index: number) => (
                  <div
                    key={index}
                    className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-gray-900">{item.item}</p>
                      <p className="text-sm text-gray-600">
                        Qty: {item.quantity}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">
                        KES {item.revenue.toFixed(2)}
                      </p>
                      <p className="text-sm text-green-600">
                        Profit: KES {item.profit.toFixed(2)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Sales by Customer */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Sales by Customer
                </h3>
                <Users className="text-gray-400" size={20} />
              </div>
              <div className="space-y-3">
                {reportsData.salesByCustomer.map(
                  (customer: any, index: number) => (
                    <div
                      key={index}
                      className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-gray-900">
                          {customer.customer}
                        </p>
                        <p className="text-sm text-gray-600">
                          Visits: {customer.visits}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">
                          KES {customer.sales.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Audit Reports */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Deleted Sales */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Deleted Sales (Audit)
                </h3>
                <Trash2 className="text-red-500" size={20} />
              </div>
              <div className="space-y-3">
                {reportsData.deletedSales.map((sale: any, index: number) => (
                  <div
                    key={index}
                    className="p-3 bg-red-50 border border-red-200 rounded-lg"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-medium text-gray-900">
                          {sale.invoice}
                        </p>
                        <p className="text-sm text-gray-600">
                          By: {sale.cashier}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-red-600">
                          KES {sale.amount.toFixed(2)}
                        </p>
                        <p className="text-xs text-gray-500">{sale.date}</p>
                      </div>
                    </div>
                    <p className="text-sm text-red-700">
                      Reason: {sale.reason}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Voided Sales */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Voided Sales
                </h3>
                <AlertTriangle className="text-yellow-500" size={20} />
              </div>
              <div className="space-y-3">
                {reportsData.voidedSales.map((sale: any, index: number) => (
                  <div
                    key={index}
                    className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-medium text-gray-900">
                          {sale.invoice}
                        </p>
                        <p className="text-sm text-gray-600">
                          By: {sale.cashier}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-yellow-600">
                          ${sale.amount.toFixed(2)}
                        </p>
                        <p className="text-xs text-gray-500">{sale.date}</p>
                      </div>
                    </div>
                    <p className="text-sm text-yellow-700">
                      Reason: {sale.reason}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Additional Reports */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Loyalty Customers */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Loyalty Customers Analysis
                </h3>
                <button
                  onClick={() => handleExportReport("loyalty")}
                  className="text-blue-600 hover:text-blue-800 text-sm flex items-center"
                >
                  <Download size={16} className="mr-1" />
                  Export
                </button>
              </div>
              <div className="space-y-3">
                {reportsData.loyaltyCustomers.map(
                  (customer: any, index: number) => (
                    <div
                      key={index}
                      className="flex justify-between items-center p-3 bg-purple-50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-gray-900">
                          {customer.name}
                        </p>
                        <p className="text-sm text-purple-600">
                          {customer.tier} • {customer.points} points
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">
                          ${customer.totalSpent.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Purchase Summary by Cashier */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Purchase Summary by Cashier
                </h3>
                <button
                  onClick={() => handleExportReport("purchases")}
                  className="text-blue-600 hover:text-blue-800 text-sm flex items-center"
                >
                  <Download size={16} className="mr-1" />
                  Export
                </button>
              </div>
              <div className="space-y-3">
                {reportsData.purchaseSummary.map(
                  (cashier: any, index: number) => (
                    <div
                      key={index}
                      className="flex justify-between items-center p-3 bg-blue-50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-gray-900">
                          {cashier.cashier}
                        </p>
                        <p className="text-sm text-gray-600">
                          {cashier.purchases} purchases
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">
                          ${cashier.total.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Quick Report Actions */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Quick Report Actions
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <button
                onClick={() => handleExportReport("stock-analysis")}
                className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center"
              >
                <Package className="mx-auto text-blue-500 mb-2" size={24} />
                <p className="font-medium text-gray-900">Stock Analysis</p>
              </button>
              <button
                onClick={() => handleExportReport("reorder-report")}
                className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center"
              >
                <AlertTriangle
                  className="mx-auto text-yellow-500 mb-2"
                  size={24}
                />
                <p className="font-medium text-gray-900">Reorder Report</p>
              </button>
              <button
                onClick={() => handleExportReport("financial-summary")}
                className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center"
              >
                <DollarSign className="mx-auto text-green-500 mb-2" size={24} />
                <p className="font-medium text-gray-900">Financial Summary</p>
              </button>
              <button
                onClick={() => handleExportReport("customer-analysis")}
                className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center"
              >
                <Users className="mx-auto text-purple-500 mb-2" size={24} />
                <p className="font-medium text-gray-900">Customer Analysis</p>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ReportsDashboard;
