import React, { useState, useEffect } from "react";
import {
  Search,
  DollarSign,
  Calendar,
  FileText,
  User,
  CreditCard,
  ArrowLeft,
  Filter,
} from "lucide-react";
import { Link } from "react-router-dom";

interface PaymentReceipt {
  id: number;
  supplier_id: number;
  supplier_name: string;
  type: "payment" | "receipt";
  amount: number;
  payment_method: string;
  reference_number: string;
  transaction_date: string;
  notes: string;
  created_at: string;
}

const PaymentsReceiptsList: React.FC = () => {
  const [transactions, setTransactions] = useState<PaymentReceipt[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    try {
      if (window.electronAPI) {
        // Load both payments and receipts
        const payments = await window.electronAPI.query(`
          SELECT sp.*, s.name as supplier_name, 'payment' as type
          FROM supplier_payments sp
          JOIN suppliers s ON sp.supplier_id = s.id
          ORDER BY sp.payment_date DESC
        `);

        const receipts = await window.electronAPI.query(`
          SELECT sr.*, s.name as supplier_name, 'receipt' as type
          FROM supplier_receipts sr
          JOIN suppliers s ON sr.supplier_id = s.id
          ORDER BY sr.receipt_date DESC
        `);

        // Combine and sort by date
        const combined = [...(payments || []), ...(receipts || [])].sort(
          (a, b) =>
            new Date(
              b.transaction_date || b.payment_date || b.receipt_date
            ).getTime() -
            new Date(
              a.transaction_date || a.payment_date || a.receipt_date
            ).getTime()
        );

        setTransactions(combined);
      } else {
        // Mock data for development
        const mockTransactions: PaymentReceipt[] = [
          {
            id: 1,
            supplier_id: 1,
            supplier_name: "Tech Solutions Ltd",
            type: "payment",
            amount: 1250.0,
            payment_method: "bank_transfer",
            reference_number: "PAY-001",
            transaction_date: "2024-01-20",
            notes: "Payment for invoice #INV-001",
            created_at: "2024-01-20T10:30:00",
          },
          {
            id: 2,
            supplier_id: 2,
            supplier_name: "Fresh Foods Co",
            type: "receipt",
            amount: 350.0,
            payment_method: "cash",
            reference_number: "REC-001",
            transaction_date: "2024-01-18",
            notes: "Refund for returned goods",
            created_at: "2024-01-18T14:15:00",
          },
          {
            id: 3,
            supplier_id: 1,
            supplier_name: "Tech Solutions Ltd",
            type: "payment",
            amount: 800.0,
            payment_method: "check",
            reference_number: "CHK-12345",
            transaction_date: "2024-01-15",
            notes: "Partial payment for outstanding balance",
            created_at: "2024-01-15T09:45:00",
          },
          {
            id: 4,
            supplier_id: 3,
            supplier_name: "Office Supplies Inc",
            type: "receipt",
            amount: 125.5,
            payment_method: "bank_transfer",
            reference_number: "REC-002",
            transaction_date: "2024-01-12",
            notes: "Credit note adjustment",
            created_at: "2024-01-12T16:20:00",
          },
        ];
        setTransactions(mockTransactions);
      }
    } catch (error) {
      console.error("Error loading transactions:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredTransactions = transactions.filter((transaction) => {
    const matchesSearch =
      transaction.supplier_name
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      transaction.reference_number
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      transaction.notes.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === "all" || transaction.type === typeFilter;
    const matchesDate =
      !dateFilter || transaction.transaction_date.includes(dateFilter);
    const matchesSupplier =
      !supplierFilter ||
      transaction.supplier_name
        .toLowerCase()
        .includes(supplierFilter.toLowerCase());

    return matchesSearch && matchesType && matchesDate && matchesSupplier;
  });

  const getTransactionIcon = (type: string) => {
    return type === "payment" ? (
      <CreditCard className="text-red-600" size={16} />
    ) : (
      <DollarSign className="text-green-600" size={16} />
    );
  };

  const getTransactionColor = (type: string) => {
    return type === "payment"
      ? "bg-red-50 text-red-800 border-red-200"
      : "bg-green-50 text-green-800 border-green-200";
  };

  const getTypeLabel = (type: string) => {
    return type === "payment" ? "Payment Made" : "Cash Received";
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString();
  };

  const formatTime = (dateStr: string) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const getPaymentMethodLabel = (method: string) => {
    switch (method) {
      case "cash":
        return "Cash";
      case "check":
        return "Check";
      case "bank_transfer":
        return "Bank Transfer";
      case "credit_card":
        return "Credit Card";
      default:
        return method;
    }
  };

  const totalPayments = filteredTransactions
    .filter((t) => t.type === "payment")
    .reduce((sum, t) => sum + t.amount, 0);

  const totalReceipts = filteredTransactions
    .filter((t) => t.type === "receipt")
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6">
        <div className="flex items-center mb-4">
          <Link
            to="/"
            className="mr-4 p-2 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              List of Payments and Receipts
            </h1>
            <p className="text-gray-600 mt-1">
              View all financial transactions with suppliers
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-blue-100 p-3 rounded-full">
              <FileText className="text-blue-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Total Transactions
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {filteredTransactions.length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-red-100 p-3 rounded-full">
              <CreditCard className="text-red-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Total Payments
              </p>
              <p className="text-2xl font-bold text-gray-900">
                KSH {totalPayments.toFixed(2)}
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
                Total Receipts
              </p>
              <p className="text-2xl font-bold text-gray-900">
                KSH {totalReceipts.toFixed(2)}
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
              <p className="text-sm font-medium text-gray-600">Net Amount</p>
              <p
                className={`text-2xl font-bold ${
                  totalPayments - totalReceipts >= 0
                    ? "text-red-600"
                    : "text-green-600"
                }`}
              >
                KSH {Math.abs(totalPayments - totalReceipts).toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={20}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search transactions..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Types</option>
            <option value="payment">Payments Only</option>
            <option value="receipt">Receipts Only</option>
          </select>

          <div className="relative">
            <Calendar
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={20}
            />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="relative">
            <Filter
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={20}
            />
            <input
              type="text"
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              placeholder="Filter by supplier..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-lg shadow">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-600 mt-2">Loading transactions...</p>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="p-8 text-center">
            <FileText className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-500">No transactions found</p>
            {searchTerm && (
              <p className="text-sm text-gray-400">
                Try adjusting your search criteria
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center">
                <FileText className="text-blue-600 mr-2" size={24} />
                <h2 className="text-xl font-semibold text-gray-900">
                  Payment & Receipt History
                </h2>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Supplier
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Reference
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Payment Method
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Notes
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredTransactions.map((transaction) => (
                    <tr
                      key={`${transaction.type}-${transaction.id}`}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {formatDate(transaction.transaction_date)}
                        </div>
                        <div className="text-sm text-gray-500">
                          {formatTime(transaction.created_at)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <User className="text-blue-600 mr-3" size={20} />
                          <div className="text-sm font-medium text-gray-900">
                            {transaction.supplier_name}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {getTransactionIcon(transaction.type)}
                          <span
                            className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full border ${getTransactionColor(
                              transaction.type
                            )}`}
                          >
                            {getTypeLabel(transaction.type)}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-mono text-gray-900">
                          {transaction.reference_number}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {getPaymentMethodLabel(transaction.payment_method)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div
                          className={`text-sm font-semibold ${
                            transaction.type === "payment"
                              ? "text-red-600"
                              : "text-green-600"
                          }`}
                        >
                          {transaction.type === "payment" ? "-" : "+"}
                          {isNaN(transaction.amount)
                            ? "—"
                            : `KSH ${transaction.amount.toFixed(2)}`}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900 max-w-xs truncate">
                          {transaction.notes && transaction.notes.trim() ? (
                            transaction.notes
                          ) : (
                            <span className="text-gray-400 italic">
                              No notes
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Summary Footer */}
            <div className="p-6 border-t border-gray-200 bg-gray-50">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
                <div className="bg-white p-4 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">
                    {filteredTransactions.length}
                  </div>
                  <div className="text-sm text-gray-600">
                    Total Transactions
                  </div>
                </div>
                <div className="bg-white p-4 rounded-lg">
                  <div className="text-2xl font-bold text-red-600">
                    {
                      filteredTransactions.filter((t) => t.type === "payment")
                        .length
                    }
                  </div>
                  <div className="text-sm text-gray-600">Payments Made</div>
                </div>
                <div className="bg-white p-4 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {
                      filteredTransactions.filter((t) => t.type === "receipt")
                        .length
                    }
                  </div>
                  <div className="text-sm text-gray-600">Cash Received</div>
                </div>
                <div className="bg-white p-4 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {
                      new Set(filteredTransactions.map((t) => t.supplier_id))
                        .size
                    }
                  </div>
                  <div className="text-sm text-gray-600">Unique Suppliers</div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Transaction Summary by Payment Method */}
      <div className="mt-6 bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Transaction Summary by Payment Method
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {["cash", "check", "bank_transfer", "credit_card"].map((method) => {
            const methodTransactions = filteredTransactions.filter(
              (t) => t.payment_method === method
            );
            const methodTotal = methodTransactions.reduce(
              (sum, t) => sum + t.amount,
              0
            );

            return (
              <div
                key={method}
                className="text-center p-4 bg-gray-50 rounded-lg"
              >
                <h4 className="font-semibold text-gray-900 mb-2">
                  {getPaymentMethodLabel(method)}
                </h4>
                <div className="space-y-1">
                  <p className="text-lg font-bold text-gray-900">
                    KSH {methodTotal.toFixed(2)}
                  </p>
                  <p className="text-sm text-gray-600">
                    {methodTransactions.length} transactions
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default PaymentsReceiptsList;
