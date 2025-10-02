import React, { useState, useEffect } from "react";

interface FinanceOverview {
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  cashFlow: number;
  accountsReceivable: number;
  accountsPayable: number;
}

interface MonthlyData {
  month: string;
  revenue: number;
  expenses: number;
  profit: number;
}

interface CashFlowEntry {
  date: string;
  inflow: number;
  outflow: number;
}

interface ExpenseEntry {
  category: string;
  amount: number;
  percentage: number;
}

interface FinanceData {
  overview: FinanceOverview;
  monthlyData: MonthlyData[];
  cashFlow: CashFlowEntry[];
  expenses: ExpenseEntry[];
}
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  CreditCard,
  Wallet,
  PieChart,
  FileText,
  AlertCircle,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";

const Finance: React.FC = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const [financeData, setFinanceData] = useState<FinanceData | null>(null);

  useEffect(() => {
    loadFinanceData();
  }, []);

  const loadFinanceData = () => {
    // Mock financial data
    setFinanceData({
      overview: {
        totalRevenue: 45230.5,
        totalExpenses: 32150.75,
        netProfit: 13079.75,
        cashFlow: 8420.3,
        accountsReceivable: 3250.0,
        accountsPayable: 1875.5,
      },
      monthlyData: [
        { month: "Jan", revenue: 12000, expenses: 8500, profit: 3500 },
        { month: "Feb", revenue: 15000, expenses: 9200, profit: 5800 },
        { month: "Mar", revenue: 13500, expenses: 8800, profit: 4700 },
        { month: "Apr", revenue: 16800, expenses: 10500, profit: 6300 },
        { month: "May", revenue: 18200, expenses: 11200, profit: 7000 },
        { month: "Jun", revenue: 20400, expenses: 12800, profit: 7600 },
      ],
      cashFlow: [
        { date: "2024-01-01", inflow: 1200, outflow: 800 },
        { date: "2024-01-02", inflow: 1500, outflow: 920 },
        { date: "2024-01-03", inflow: 1100, outflow: 750 },
        { date: "2024-01-04", inflow: 1800, outflow: 1200 },
        { date: "2024-01-05", inflow: 1600, outflow: 980 },
        { date: "2024-01-06", inflow: 2100, outflow: 1350 },
        { date: "2024-01-07", inflow: 1400, outflow: 890 },
      ],
      expenses: [
        { category: "Inventory", amount: 15000, percentage: 47 },
        { category: "Rent", amount: 3000, percentage: 9 },
        { category: "Utilities", amount: 800, percentage: 2 },
        { category: "Staff", amount: 8500, percentage: 26 },
        { category: "Marketing", amount: 1200, percentage: 4 },
        { category: "Other", amount: 3650, percentage: 12 },
      ],
    });
  };

  if (!financeData) {
    return (
      <div className="p-6 flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-3xl font-bold text-gray-900">Finance</h1>
          <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center">
            <FileText className="mr-2" size={20} />
            Generate Report
          </button>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 mb-6">
          {[
            { id: "overview", label: "Overview", icon: DollarSign },
            { id: "cash-flow", label: "Cash Flow", icon: TrendingUp },
            { id: "expenses", label: "Expenses", icon: PieChart },
            { id: "accounts", label: "Accounts", icon: CreditCard },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                activeTab === tab.id
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              <tab.icon className="mr-2" size={16} />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Overview Tab */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Financial Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-green-100 p-3 rounded-full">
                  <TrendingUp className="text-green-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Total Revenue
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    KSH{financeData.overview.totalRevenue.toFixed(2)}
                  </p>
                  <div className="flex items-center text-sm text-green-600">
                    <TrendingUp size={14} className="mr-1" />
                    +15.3% from last month
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-red-100 p-3 rounded-full">
                  <TrendingDown className="text-red-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Total Expenses
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    KSH{financeData.overview.totalExpenses.toFixed(2)}
                  </p>
                  <div className="flex items-center text-sm text-red-600">
                    <TrendingUp size={14} className="mr-1" />
                    +8.7% from last month
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-blue-100 p-3 rounded-full">
                  <DollarSign className="text-blue-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Net Profit
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    KSH{financeData.overview.netProfit.toFixed(2)}
                  </p>
                  <div className="flex items-center text-sm text-green-600">
                    <TrendingUp size={14} className="mr-1" />
                    +28.9% from last month
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Revenue vs Expenses Chart */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Revenue vs Expenses
            </h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={financeData.monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value) => [`KSH${value}`, ""]} />
                  <Bar dataKey="revenue" fill="#10b981" name="Revenue" />
                  <Bar dataKey="expenses" fill="#ef4444" name="Expenses" />
                  <Bar dataKey="profit" fill="#3b82f6" name="Profit" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Additional Financial Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Key Metrics
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Cash Flow</span>
                  <span
                    className={`font-semibold ${
                      financeData.overview.cashFlow >= 0
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    KSH{financeData.overview.cashFlow.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Accounts Receivable</span>
                  <span className="font-semibold text-gray-900">
                    KSH{financeData.overview.accountsReceivable.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Accounts Payable</span>
                  <span className="font-semibold text-gray-900">
                    KSH{financeData.overview.accountsPayable.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Profit Margin</span>
                  <span className="font-semibold text-green-600">
                    {(
                      (financeData.overview.netProfit /
                        financeData.overview.totalRevenue) *
                      100
                    ).toFixed(1)}
                    %
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Financial Alerts
              </h3>
              <div className="space-y-3">
                <div className="flex items-start p-3 bg-yellow-50 border border-yellow-200 rounded">
                  <AlertCircle className="text-yellow-600 mt-0.5" size={16} />
                  <div className="ml-2">
                    <p className="text-sm font-medium text-yellow-800">
                      Low Cash Flow Warning
                    </p>
                    <p className="text-xs text-yellow-700">
                      Consider reviewing payment terms
                    </p>
                  </div>
                </div>
                <div className="flex items-start p-3 bg-blue-50 border border-blue-200 rounded">
                  <AlertCircle className="text-blue-600 mt-0.5" size={16} />
                  <div className="ml-2">
                    <p className="text-sm font-medium text-blue-800">
                      Expense Increase
                    </p>
                    <p className="text-xs text-blue-700">
                      Expenses increased 8.7% this month
                    </p>
                  </div>
                </div>
                <div className="flex items-start p-3 bg-green-50 border border-green-200 rounded">
                  <AlertCircle className="text-green-600 mt-0.5" size={16} />
                  <div className="ml-2">
                    <p className="text-sm font-medium text-green-800">
                      Revenue Growth
                    </p>
                    <p className="text-xs text-green-700">
                      Strong revenue growth this quarter
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cash Flow Tab */}
      {activeTab === "cash-flow" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-green-100 p-3 rounded-full">
                  <TrendingUp className="text-green-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Cash Inflow
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    KSH
                    {financeData.cashFlow
                      .reduce(
                        (sum: number, day: CashFlowEntry) => sum + day.inflow,
                        0
                      )
                      .toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-red-100 p-3 rounded-full">
                  <TrendingDown className="text-red-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Cash Outflow
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    KSH
                    {financeData.cashFlow
                      .reduce(
                        (sum: number, day: CashFlowEntry) => sum + day.outflow,
                        0
                      )
                      .toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-blue-100 p-3 rounded-full">
                  <Wallet className="text-blue-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Net Cash Flow
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    KSH
                    {(
                      financeData.cashFlow.reduce(
                        (sum: number, day: CashFlowEntry) => sum + day.inflow,
                        0
                      ) -
                      financeData.cashFlow.reduce(
                        (sum: number, day: CashFlowEntry) => sum + day.outflow,
                        0
                      )
                    ).toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Cash Flow Trend
            </h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={financeData.cashFlow}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip formatter={(value) => [`KSH${value}`, ""]} />
                  <Line
                    type="monotone"
                    dataKey="inflow"
                    stroke="#10b981"
                    strokeWidth={2}
                    name="Inflow"
                  />
                  <Line
                    type="monotone"
                    dataKey="outflow"
                    stroke="#ef4444"
                    strokeWidth={2}
                    name="Outflow"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Expenses Tab */}
      {activeTab === "expenses" && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Expense Breakdown
            </h2>
            <div className="space-y-4">
              {financeData.expenses.map(
                (expense: ExpenseEntry, index: number) => (
                  <div
                    key={index}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center">
                      <div
                        className={`w-4 h-4 rounded-full mr-3`}
                        style={{
                          backgroundColor: `hsl(${index * 60}, 70%, 50%)`,
                        }}
                      ></div>
                      <span className="font-medium text-gray-900">
                        {expense.category}
                      </span>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="w-24 bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{ width: `${expense.percentage}%` }}
                        ></div>
                      </div>
                      <span className="text-sm text-gray-500">
                        {expense.percentage}%
                      </span>
                      <span className="font-semibold text-gray-900 w-20 text-right">
                        KSH{expense.amount.toFixed(2)}
                      </span>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Accounts Tab */}
      {activeTab === "accounts" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Accounts Receivable
              </h3>
              <div className="text-center py-8">
                <CreditCard className="mx-auto text-gray-400 mb-4" size={48} />
                <p className="text-gray-500">No outstanding receivables</p>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Accounts Payable
              </h3>
              <div className="text-center py-8">
                <FileText className="mx-auto text-gray-400 mb-4" size={48} />
                <p className="text-gray-500">No outstanding payables</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Finance;
