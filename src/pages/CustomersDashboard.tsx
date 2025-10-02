import React, { useState, useEffect } from "react";
import {
  Users,
  Plus,
  Star,
  CreditCard,
  Receipt,
  TrendingUp,
  DollarSign,
  ShoppingCart,
  Gift,
  AlertCircle,
  Phone,
  Mail,
} from "lucide-react";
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

const CustomersDashboard: React.FC = () => {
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
  interface Customer {
    id: number;
    name: string;
    phone: string;
    email: string;
    tier: string;
    totalSpent: number;
    visits?: number;
    loyaltyPoints?: number;
    lastVisit?: string;
    // add other fields as needed
  }
  interface CustomerSegment {
    name: string;
    percentage: number;
    count: number;
  }
  interface Invoice {
    customer: string;
    invoice: string;
    amount: number;
    daysOverdue: number;
  }
  interface Payment {
    customer: string;
    method: string;
    date: string;
    amount: number;
  }
  interface CustomersSummary {
    totalCustomers: number;
    newCustomers: number;
    loyaltyMembers: number;
    vipCustomers: number;
    totalSales: number;
    averageOrderValue: number;
  }
  interface LoyaltyProgramStats {
    totalPointsIssued: number;
    totalPointsRedeemed: number;
    activeMembers: number;
    redemptionRate: number;
  }
  interface SalesOverviewEntry {
    date: string;
    sales: number;
  }
  interface CustomersData {
    summary: CustomersSummary;
    salesOverview: SalesOverviewEntry[];
    topCustomers: Customer[];
    customerSegments: CustomerSegment[];
    unpaidInvoices: Invoice[];
    recentPayments: Payment[];
    loyaltyProgram: LoyaltyProgramStats;
    // add other fields as needed
  }
  const [customersData, setCustomersData] = useState<CustomersData | null>(
    null
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCustomersData();
  }, []);

  const loadCustomersData = async () => {
    try {
      setLoading(true);
      if (window.electronAPI) {
        const data = await window.electronAPI.getCustomersData();
        setCustomersData(data);
      }
    } catch (error) {
      console.error("Error loading customers data:", error);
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

  const getTierColor = (tier: string) => {
    switch (tier) {
      case "VIP":
        return "bg-purple-100 text-purple-800";
      case "Gold":
        return "bg-yellow-100 text-yellow-800";
      case "Silver":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-blue-100 text-blue-800";
    }
  };

  const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6"];

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Customers Dashboard
          </h1>
          <p className="text-gray-600 mt-1">
            Customer management and sales overview
          </p>
        </div>
        <div className="flex flex-col md:items-end">
          <div className="text-sm text-gray-500">Current Date</div>
          <div className="font-semibold text-gray-900">{dateStr}</div>
          <div className="text-sm text-gray-500">Current Time</div>
          <div className="font-mono font-semibold text-gray-900">{timeStr}</div>
        </div>
      </div>

      {customersData && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-blue-100 p-3 rounded-full">
                  <Users className="text-blue-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Total Customers
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {customersData.summary.totalCustomers}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-green-100 p-3 rounded-full">
                  <TrendingUp className="text-green-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    New Customers
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {customersData.summary.newCustomers}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-purple-100 p-3 rounded-full">
                  <Star className="text-purple-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Loyalty Members
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {customersData.summary.loyaltyMembers}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-yellow-100 p-3 rounded-full">
                  <Gift className="text-yellow-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    VIP Customers
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {customersData.summary.vipCustomers}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-green-100 p-3 rounded-full">
                  <DollarSign className="text-green-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Total Sales
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    ${customersData.summary.totalSales.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-indigo-100 p-3 rounded-full">
                  <ShoppingCart className="text-indigo-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Avg Order Value
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    ${customersData.summary.averageOrderValue.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Sales Overview Chart */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Sales & Returns Overview
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={customersData.salesOverview}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="newSales" fill="#10b981" name="New Sales" />
                    <Bar dataKey="returns" fill="#ef4444" name="Returns" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Customer Segments */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Customer Segments
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={customersData.customerSegments}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="count"
                      label={(entry) => `${entry.name}: ${entry.percentage}%`}
                    >
                      {customersData.customerSegments.map(
                        (_: CustomerSegment, index: number) => (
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
            {/* Top Customers */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Top Customers
              </h3>
              <div className="space-y-4">
                {customersData.topCustomers.map((customer: Customer) => (
                  <div
                    key={customer.id}
                    className="border border-gray-200 rounded-lg p-4"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-medium text-gray-900">
                          {customer.name}
                        </h4>
                        <div className="flex items-center text-sm text-gray-600 mt-1">
                          <Phone size={12} className="mr-1" />
                          <span className="mr-3">{customer.phone}</span>
                          <Mail size={12} className="mr-1" />
                          <span>{customer.email}</span>
                        </div>
                      </div>
                      <span
                        className={`text-xs px-2 py-1 rounded-full ${getTierColor(
                          customer.tier
                        )}`}
                      >
                        {customer.tier}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-gray-600">Total Spent</p>
                        <p className="font-semibold text-gray-900">
                          ${customer.totalSpent.toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600">Visits</p>
                        <p className="font-semibold text-gray-900">
                          {customer.visits}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600">Loyalty Points</p>
                        <p className="font-semibold text-purple-600">
                          {customer.loyaltyPoints}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600">Last Visit</p>
                        <p className="font-semibold text-gray-900">
                          {customer.lastVisit}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Unpaid Invoices */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Unpaid Invoices
                </h3>
                <AlertCircle className="text-red-500" size={20} />
              </div>
              <div className="space-y-3">
                {customersData.unpaidInvoices.map(
                  (invoice: Invoice, index: number) => (
                    <div
                      key={index}
                      className="p-3 bg-red-50 border border-red-200 rounded-lg"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-medium text-gray-900">
                            {invoice.customer}
                          </p>
                          <p className="text-sm text-gray-600">
                            {invoice.invoice}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-red-600">
                            ${invoice.amount.toFixed(2)}
                          </p>
                          <p className="text-xs text-red-500">
                            {invoice.daysOverdue} days overdue
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Recent Payments */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Recent Payments
              </h3>
              <div className="space-y-3">
                {customersData.recentPayments.map(
                  (payment: Payment, index: number) => (
                    <div
                      key={index}
                      className="flex justify-between items-center p-3 bg-green-50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-gray-900">
                          {payment.customer}
                        </p>
                        <p className="text-sm text-gray-600">
                          {payment.method} • {payment.date}
                        </p>
                      </div>
                      <p className="font-semibold text-green-600">
                        ${payment.amount.toFixed(2)}
                      </p>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Loyalty Program Overview */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Loyalty Program Overview
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="bg-purple-100 p-4 rounded-full w-16 h-16 mx-auto mb-3 flex items-center justify-center">
                  <Star className="text-purple-600" size={32} />
                </div>
                <p className="text-2xl font-bold text-gray-900">
                  {customersData.loyaltyProgram.totalPointsIssued.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Points Issued</p>
              </div>

              <div className="text-center">
                <div className="bg-green-100 p-4 rounded-full w-16 h-16 mx-auto mb-3 flex items-center justify-center">
                  <Gift className="text-green-600" size={32} />
                </div>
                <p className="text-2xl font-bold text-gray-900">
                  {customersData.loyaltyProgram.totalPointsRedeemed.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Points Redeemed</p>
              </div>

              <div className="text-center">
                <div className="bg-blue-100 p-4 rounded-full w-16 h-16 mx-auto mb-3 flex items-center justify-center">
                  <Users className="text-blue-600" size={32} />
                </div>
                <p className="text-2xl font-bold text-gray-900">
                  {customersData.loyaltyProgram.activeMembers}
                </p>
                <p className="text-sm text-gray-600">Active Members</p>
              </div>

              <div className="text-center">
                <div className="bg-yellow-100 p-4 rounded-full w-16 h-16 mx-auto mb-3 flex items-center justify-center">
                  <TrendingUp className="text-yellow-600" size={32} />
                </div>
                <p className="text-2xl font-bold text-gray-900">
                  {customersData.loyaltyProgram.redemptionRate}%
                </p>
                <p className="text-sm text-gray-600">Redemption Rate</p>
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
                <p className="font-medium text-gray-900">Add Customer</p>
              </button>
              <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center">
                <Receipt className="mx-auto text-green-500 mb-2" size={24} />
                <p className="font-medium text-gray-900">New Sale</p>
              </button>
              <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center">
                <CreditCard
                  className="mx-auto text-purple-500 mb-2"
                  size={24}
                />
                <p className="font-medium text-gray-900">Record Payment</p>
              </button>
              <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center">
                <Star className="mx-auto text-yellow-500 mb-2" size={24} />
                <p className="font-medium text-gray-900">Loyalty Report</p>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default CustomersDashboard;
