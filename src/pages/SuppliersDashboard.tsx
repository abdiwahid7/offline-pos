import React, { useState, useEffect } from "react";
import {
  Truck,
  Plus,
  Package,
  Clock,
  CheckCircle,
  XCircle,
  Star,
  Phone,
  Mail,
} from "lucide-react";
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";

const SuppliersDashboard: React.FC = () => {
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
  const [suppliersData, setSuppliersData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSuppliersData();
  }, []);

  const loadSuppliersData = async () => {
    try {
      setLoading(true);
      if (window.electronAPI) {
        const data = await window.electronAPI.getSuppliersData();
        setSuppliersData(data);
      }
    } catch (error) {
      console.error("Error loading suppliers data:", error);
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "text-green-600 bg-green-100";
      case "pending":
        return "text-yellow-600 bg-yellow-100";
      case "overdue":
        return "text-red-600 bg-red-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  const getRatingStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        size={16}
        className={
          i < Math.floor(rating)
            ? "text-yellow-400 fill-current"
            : "text-gray-300"
        }
      />
    ));
  };

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Suppliers Dashboard
          </h1>
          <p className="text-gray-600 mt-1">
            Supplier management and procurement overview
          </p>
        </div>
        <div className="flex flex-col md:items-end">
          <div className="text-sm text-gray-500">Current Date</div>
          <div className="font-semibold text-gray-900">{dateStr}</div>
          <div className="text-sm text-gray-500">Current Time</div>
          <div className="font-mono font-semibold text-gray-900">{timeStr}</div>
        </div>
      </div>

      {suppliersData && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-blue-100 p-3 rounded-full">
                  <Truck className="text-blue-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Total Suppliers
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {suppliersData.summary.totalSuppliers}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-green-100 p-3 rounded-full">
                  <CheckCircle className="text-green-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Active Suppliers
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {suppliersData.summary.activeSuppliers}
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
                    Total Payable
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    KES {suppliersData.summary.totalPayable.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-green-100 p-3 rounded-full">
                  <Package className="text-green-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Receivable
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    KES {suppliersData.summary.totalReceivable.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-yellow-100 p-3 rounded-full">
                  <Clock className="text-yellow-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Pending Orders
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {suppliersData.summary.pendingOrders}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="bg-purple-100 p-3 rounded-full">
                  <Package className="text-purple-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">
                    Completed Orders
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {suppliersData.summary.completedOrders}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Goods Received Chart */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Goods Received Trends
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={suppliersData.goodsReceived}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip
                      formatter={(value, name) => [
                        name === "value" ? `KES {value}` : value,
                        name === "value" ? "Value" : "Received",
                      ]}
                    />
                    <Line
                      type="monotone"
                      dataKey="received"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      name="Items Received"
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#10b981"
                      strokeWidth={2}
                      name="Value"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Payment Summary */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Payment Summary
              </h2>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-4 bg-green-50 rounded-lg">
                  <div>
                    <p className="font-medium text-green-800">Total Paid</p>
                    <p className="text-sm text-green-600">This month</p>
                  </div>
                  <p className="text-2xl font-bold text-green-800">
                    KES {suppliersData.paymentSummary.totalPaid.toFixed(2)}
                  </p>
                </div>

                <div className="flex justify-between items-center p-4 bg-yellow-50 rounded-lg">
                  <div>
                    <p className="font-medium text-yellow-800">
                      Pending Payments
                    </p>
                    <p className="text-sm text-yellow-600">Due soon</p>
                  </div>
                  <p className="text-2xl font-bold text-yellow-800">
                    KES{" "}
                    {suppliersData.paymentSummary.pendingPayments.toFixed(2)}
                  </p>
                </div>

                <div className="flex justify-between items-center p-4 bg-red-50 rounded-lg">
                  <div>
                    <p className="font-medium text-red-800">Overdue Payments</p>
                    <p className="text-sm text-red-600">Requires attention</p>
                  </div>
                  <p className="text-2xl font-bold text-red-800">
                    KES{" "}
                    {suppliersData.paymentSummary.overduePayments.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Information */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* Top Suppliers */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Top Suppliers
              </h3>
              <div className="space-y-4">
                {suppliersData.topSuppliers.map((supplier: any) => (
                  <div
                    key={supplier.id}
                    className="border border-gray-200 rounded-lg p-4"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-medium text-gray-900">
                          {supplier.name}
                        </h4>
                        <p className="text-sm text-gray-600">
                          {supplier.contact}
                        </p>
                      </div>
                      <div className="flex">
                        {getRatingStars(supplier.rating)}
                      </div>
                    </div>

                    <div className="flex items-center text-sm text-gray-600 mb-2">
                      <Phone size={14} className="mr-1" />
                      <span className="mr-4">{supplier.phone}</span>
                      <Mail size={14} className="mr-1" />
                      <span>{supplier.email}</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span
                        className={`text-sm font-medium ${
                          supplier.balance < 0
                            ? "text-red-600"
                            : "text-green-600"
                        }`}
                      >
                        Balance: KES {Math.abs(supplier.balance).toFixed(2)}
                        {supplier.balance < 0 ? " (Owe)" : " (Credit)"}
                      </span>
                      <span className="text-xs text-gray-500">
                        Last order: {supplier.lastOrder}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Transactions */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Recent Transactions
              </h3>
              <div className="space-y-3">
                {suppliersData.recentTransactions.map((transaction: any) => (
                  <div
                    key={transaction.id}
                    className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-gray-900">
                        {transaction.supplier}
                      </p>
                      <p className="text-sm text-gray-600">
                        {transaction.type}
                      </p>
                      <p className="text-xs text-gray-500">
                        {transaction.date}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`font-semibold ${
                          transaction.amount > 0
                            ? "text-red-600"
                            : "text-green-600"
                        }`}
                      >
                        KES {Math.abs(transaction.amount).toFixed(2)}
                      </p>
                      <span
                        className={`text-xs px-2 py-1 rounded-full ${getStatusColor(
                          transaction.status
                        )}`}
                      >
                        {transaction.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Return Goods Status */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Return Goods Status
              </h3>
              <div className="space-y-3">
                {suppliersData.returnGoods.map(
                  (returnItem: any, index: number) => (
                    <div
                      key={index}
                      className="p-3 border border-gray-200 rounded-lg"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-medium text-gray-900">
                            {returnItem.supplier}
                          </p>
                          <p className="text-sm text-gray-600">
                            {returnItem.item}
                          </p>
                        </div>
                        <span
                          className={`text-xs px-2 py-1 rounded-full ${getStatusColor(
                            returnItem.status
                          )}`}
                        >
                          {returnItem.status}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600">
                          Qty: {returnItem.quantity}
                        </span>
                        <span className="font-semibold text-gray-900">
                          KES {returnItem.value.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )
                )}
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
                <p className="font-medium text-gray-900">New Purchase Order</p>
              </button>
              <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center">
                <Package className="mx-auto text-green-500 mb-2" size={24} />
                <p className="font-medium text-gray-900">Record Payment</p>
              </button>
              <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center">
                <Package className="mx-auto text-purple-500 mb-2" size={24} />
                <p className="font-medium text-gray-900">Receive Goods</p>
              </button>
              <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center">
                <XCircle className="mx-auto text-red-500 mb-2" size={24} />
                <p className="font-medium text-gray-900">Return Goods</p>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default SuppliersDashboard;
