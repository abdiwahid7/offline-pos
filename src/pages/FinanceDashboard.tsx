import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  CreditCard,
  Wallet,
  PieChart,
  FileText,
  AlertCircle,
  Download,
  BarChart3,
  Calculator,
} from "lucide-react";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
} from "recharts";
interface BalanceSheet {
  totalAssets: number;
  cashOnHand: number;
  inventory: number;
  accountsReceivable: number;
  totalLiabilities: number;
  accountsPayable: number;
  equity: number;
}
import React, { useState, useEffect } from "react";
interface AccountStatement {
  account: string;
  type: string;
  balance: number;
  change: number;
}

interface ExpenseBreakdownEntry {
  category: string;
  amount: number;
  percentage: number;
}

interface FinanceDashboardData {
  expenseBreakdown: ExpenseBreakdownEntry[];
  balanceSheet: BalanceSheet;
  accountStatements: AccountStatement[];
  cashFlow: { date: string; inflow: number; outflow: number }[];
  agingAnalysis: AgingAnalysis;
  profitLoss: ProfitLoss;
  financialRatios: FinancialRatios;
}
interface ProfitLoss {
  revenue: number;
  netProfit: number;
  profitMargin: number;
}
interface AgingBucket {
  percentage: number;
  amount: number;
}
interface AgingAnalysis {
  current: AgingBucket;
  days30: AgingBucket;
  days60: AgingBucket;
  days90: AgingBucket;
}
interface FinancialRatios {
  currentRatio: number;
  quickRatio: number;
  debtToEquity: number;
  returnOnAssets: number;
  grossMarginRatio: number;
  netMarginRatio: number;
}

const FinanceDashboard: React.FC = () => {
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
  const [financeData, setFinanceData] = useState<FinanceDashboardData | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState("30days");

  useEffect(() => {
    async function loadFinanceData() {
      try {
        setLoading(true);
        if (window.electronAPI) {
          // Pass selectedPeriod to backend for correct filtering
          const data = await window.electronAPI.invoke(
            "get-finance-dashboard-data",
            { period: selectedPeriod }
          );
          setFinanceData(data);
        }
      } catch (error) {
        setFinanceData(null);
        console.error("Error loading finance data:", error);
      } finally {
        setLoading(false);
      }
    }
    loadFinanceData();
  }, [selectedPeriod]);

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const COLORS = [
    "#3b82f6",
    "#10b981",
    "#f59e0b",
    "#ef4444",
    "#8b5cf6",
    "#06b6d4",
  ];

  const getChangeColor = (change: number) => {
    if (change > 0) return "text-green-600";
    if (change < 0) return "text-red-600";
    return "text-gray-600";
  };

  const getChangeIcon = (change: number) => {
    if (change > 0) return <TrendingUp size={16} />;
    if (change < 0) return <TrendingDown size={16} />;
    return null;
  };

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Finance Dashboard
          </h1>
          <p className="text-gray-600 mt-1">
            Financial overview and accounting management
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
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
            <option value="90days">Last 90 Days</option>
            <option value="1year">Last Year</option>
          </select>
          <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center">
            <Download className="mr-2" size={20} />
            Export Report
          </button>
        </div>
      </div>

      {financeData && (
        <>
          {/* Key Financial Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-green-100 p-3 rounded-full">
                  <DollarSign className="text-green-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Total Revenue
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    KSH{financeData.profitLoss.revenue.toFixed(2)}
                  </p>
                  <div className="flex items-center text-sm text-green-600">
                    <TrendingUp size={14} className="mr-1" />
                    +15.3% from last period
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-blue-100 p-3 rounded-full">
                  <BarChart3 className="text-blue-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Net Profit
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    KSH{financeData.profitLoss.netProfit.toFixed(2)}
                  </p>
                  <div className="flex items-center text-sm text-blue-600">
                    <span>{financeData.profitLoss.profitMargin}% margin</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-purple-100 p-3 rounded-full">
                  <Wallet className="text-purple-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Cash on Hand
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    KSH{financeData.balanceSheet.cashOnHand.toFixed(2)}
                  </p>
                  <div className="flex items-center text-sm text-green-600">
                    <TrendingUp size={14} className="mr-1" />
                    +8.7% from last month
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-yellow-100 p-3 rounded-full">
                  <Calculator className="text-yellow-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Total Assets
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    KSH{financeData.balanceSheet.totalAssets.toFixed(2)}
                  </p>
                  <div className="flex items-center text-sm text-green-600">
                    <TrendingUp size={14} className="mr-1" />
                    +12.4% growth
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Cash Flow Chart */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">
                  Cash Flow Trend
                </h2>
                <Wallet className="text-gray-400" size={20} />
              </div>
              <div className="h-64">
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
                      name="Cash Inflow"
                    />
                    <Line
                      type="monotone"
                      dataKey="outflow"
                      stroke="#ef4444"
                      strokeWidth={2}
                      name="Cash Outflow"
                    />
                    <Line
                      type="monotone"
                      dataKey="net"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      name="Net Cash Flow"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Expense Breakdown */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">
                  Expense Breakdown
                </h2>
                <PieChart className="text-gray-400" size={20} />
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={financeData.expenseBreakdown}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="amount"
                      label={(entry) =>
                        `${entry.category}: ${entry.percentage}%`
                      }
                    >
                      {financeData.expenseBreakdown.map((_, index: number) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`KSH${value}`, "Amount"]} />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Balance Sheet Overview */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Balance Sheet Overview
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <h3 className="font-semibold text-green-800 mb-2">Assets</h3>
                <p className="text-2xl font-bold text-green-900">
                  KSH{financeData.balanceSheet.totalAssets.toFixed(2)}
                </p>
                <div className="mt-2 space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Cash:</span>
                    <span>
                      KSH{financeData.balanceSheet.cashOnHand.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Inventory:</span>
                    <span>
                      KSH{financeData.balanceSheet.inventory.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Receivables:</span>
                    <span>
                      KSH
                      {financeData.balanceSheet.accountsReceivable.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-center p-4 bg-red-50 rounded-lg">
                <h3 className="font-semibold text-red-800 mb-2">Liabilities</h3>
                <p className="text-2xl font-bold text-red-900">
                  KSH{financeData.balanceSheet.totalLiabilities.toFixed(2)}
                </p>
                <div className="mt-2 space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Payables:</span>
                    <span>
                      KSH{financeData.balanceSheet.accountsPayable.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <h3 className="font-semibold text-blue-800 mb-2">Equity</h3>
                <p className="text-2xl font-bold text-blue-900">
                  KSH{financeData.balanceSheet.equity.toFixed(2)}
                </p>
                <div className="mt-2 text-sm text-blue-700">Owner's Equity</div>
              </div>
            </div>
          </div>

          {/* Detailed Information */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* Account Statements */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Account Statements
              </h3>
              <div className="space-y-3">
                {financeData.accountStatements.map(
                  (account: AccountStatement, index: number) => (
                    <div
                      key={index}
                      className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-gray-900">
                          {account.account}
                        </p>
                        <p className="text-sm text-gray-600 capitalize">
                          {account.type}
                        </p>
                      </div>
                      <div className="text-right">
                        <p
                          className={`font-semibold ${
                            account.balance >= 0
                              ? "text-gray-900"
                              : "text-red-600"
                          }`}
                        >
                          KSH{Math.abs(account.balance).toFixed(2)}
                        </p>
                        <div
                          className={`flex items-center text-sm ${getChangeColor(
                            account.change
                          )}`}
                        >
                          {getChangeIcon(account.change)}
                          <span className="ml-1">
                            {Math.abs(account.change)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Aging Analysis */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Aging Analysis
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                  <div>
                    <p className="font-medium text-green-800">
                      Current (0-30 days)
                    </p>
                    <p className="text-sm text-green-600">
                      {financeData.agingAnalysis.current.percentage}% of total
                    </p>
                  </div>
                  <p className="font-semibold text-green-900">
                    KSH{financeData.agingAnalysis.current.amount.toFixed(2)}
                  </p>
                </div>

                <div className="flex justify-between items-center p-3 bg-yellow-50 rounded-lg">
                  <div>
                    <p className="font-medium text-yellow-800">30-60 days</p>
                    <p className="text-sm text-yellow-600">
                      {financeData.agingAnalysis.days30.percentage}% of total
                    </p>
                  </div>
                  <p className="font-semibold text-yellow-900">
                    KSH{financeData.agingAnalysis.days30.amount.toFixed(2)}
                  </p>
                </div>

                <div className="flex justify-between items-center p-3 bg-orange-50 rounded-lg">
                  <div>
                    <p className="font-medium text-orange-800">60-90 days</p>
                    <p className="text-sm text-orange-600">
                      {financeData.agingAnalysis.days60.percentage}% of total
                    </p>
                  </div>
                  <p className="font-semibold text-orange-900">
                    KSH{financeData.agingAnalysis.days60.amount.toFixed(2)}
                  </p>
                </div>

                <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                  <div>
                    <p className="font-medium text-red-800">90+ days</p>
                    <p className="text-sm text-red-600">
                      {financeData.agingAnalysis.days90.percentage}% of total
                    </p>
                  </div>
                  <p className="font-semibold text-red-900">
                    KSH{financeData.agingAnalysis.days90.amount.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            {/* Financial Ratios */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Financial Ratios
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Current Ratio</span>
                  <span className="font-semibold text-gray-900">
                    {financeData.financialRatios.currentRatio}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Quick Ratio</span>
                  <span className="font-semibold text-gray-900">
                    {financeData.financialRatios.quickRatio}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Debt-to-Equity</span>
                  <span className="font-semibold text-gray-900">
                    {financeData.financialRatios.debtToEquity}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Return on Assets</span>
                  <span className="font-semibold text-green-600">
                    {financeData.financialRatios.returnOnAssets}%
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Gross Margin</span>
                  <span className="font-semibold text-green-600">
                    {financeData.financialRatios.grossMarginRatio}%
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Net Margin</span>
                  <span className="font-semibold text-green-600">
                    {financeData.financialRatios.netMarginRatio}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Quick Financial Actions
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center">
                <FileText className="mx-auto text-blue-500 mb-2" size={24} />
                <p className="font-medium text-gray-900">Generate P&L</p>
              </button>
              <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center">
                <BarChart3 className="mx-auto text-green-500 mb-2" size={24} />
                <p className="font-medium text-gray-900">Balance Sheet</p>
              </button>
              <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center">
                <CreditCard
                  className="mx-auto text-purple-500 mb-2"
                  size={24}
                />
                <p className="font-medium text-gray-900">Cash Flow Report</p>
              </button>
              <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center">
                <AlertCircle
                  className="mx-auto text-orange-500 mb-2"
                  size={24}
                />
                <p className="font-medium text-gray-900">Aging Report</p>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default FinanceDashboard;
