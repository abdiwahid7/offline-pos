import React, { useState } from "react";
import { CreditCard, Search, Download } from "lucide-react";

const CreditSalesPeriod: React.FC = () => {
  const today = new Date().toISOString().split("T")[0];
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  type Sale = {
    id: number;
    receipt_number: string;
    customer_name: string | null;
    cashier: string;
    created_at: string;
    total_amount: number;
    paid_amount: number;
  };
  type Summary = {
    total_transactions: number;
    total_amount: number;
    total_paid: number;
    total_due: number;
  };
  const [sales, setSales] = useState<Sale[]>([]);
  const [summary, setSummary] = useState<Summary>({
    total_transactions: 0,
    total_amount: 0,
    total_paid: 0,
    total_due: 0,
  });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  const loadSales = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(
          `SELECT s.*, c.name as customer_name, u.username as cashier
           FROM sales s
           LEFT JOIN customers c ON s.customer_id = c.id
           LEFT JOIN users u ON s.user_id = u.id
           WHERE DATE(s.created_at) BETWEEN ? AND ? AND s.payment_method = 'credit'
           ORDER BY s.created_at DESC`,
          [fromDate, toDate]
        );
        setSales(result || []);
        const sum = await window.electronAPI.query(
          `SELECT COUNT(*) as total_transactions, COALESCE(SUM(total_amount),0) as total_amount, COALESCE(SUM(paid_amount),0) as total_paid, COALESCE(SUM(total_amount - paid_amount),0) as total_due
           FROM sales WHERE DATE(created_at) BETWEEN ? AND ? AND payment_method = 'credit'`,
          [fromDate, toDate]
        );
        setSummary(
          sum[0] || {
            total_transactions: 0,
            total_amount: 0,
            total_paid: 0,
            total_due: 0,
          }
        );
      }
    } catch {
      setSales([]);
      setSummary({
        total_transactions: 0,
        total_amount: 0,
        total_paid: 0,
        total_due: 0,
      });
    }
    setLoading(false);
  };

  React.useEffect(() => {
    loadSales();
    // eslint-disable-next-line
  }, [fromDate, toDate]);

  const filteredSales = sales.filter(
    (s) =>
      search === "" ||
      (s.customer_name &&
        s.customer_name.toLowerCase().includes(search.toLowerCase())) ||
      (s.receipt_number &&
        s.receipt_number.toLowerCase().includes(search.toLowerCase())) ||
      (s.cashier && s.cashier.toLowerCase().includes(search.toLowerCase()))
  );

  // Export handler
  const handleExport = async () => {
    if (!window.electronAPI) return;
    const res = await window.electronAPI.invoke("export-report", {
      reportType: "sales",
      period: "period",
    });
    if (res.success) {
      alert("Report exported successfully to: " + res.filePath);
    } else {
      alert("Export failed: " + (res.message || "Unknown error"));
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Credit Sales By Period
          </h1>
          <p className="text-gray-600">View credit sales for a date range</p>
        </div>
        <div className="flex items-center gap-2">
          <CreditCard className="text-blue-600" size={24} />
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <span className="mx-2 text-gray-500">to</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex flex-wrap gap-8 items-center justify-between mb-4">
          <div>
            <div className="text-gray-500 text-xs uppercase">
              Total Transactions
            </div>
            <div className="text-2xl font-bold">
              {summary.total_transactions}
            </div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">
              Total Credit Amount
            </div>
            <div className="text-2xl font-bold text-blue-700">
              KSH {summary.total_amount}
            </div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Total Paid</div>
            <div className="text-2xl font-bold text-green-700">
              KSH {summary.total_paid}
            </div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Total Due</div>
            <div className="text-2xl font-bold text-red-700">
              KSH {summary.total_due}
            </div>
          </div>
          <button
            className="ml-auto flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
            onClick={handleExport}
          >
            <Download size={18} /> Export
          </button>
        </div>
        <div className="flex items-center mb-4">
          <div className="relative w-full md:w-1/3">
            <input
              type="text"
              placeholder="Search by customer, receipt, cashier..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg w-full focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <Search
              className="absolute left-2 top-2.5 text-gray-400"
              size={18}
            />
          </div>
        </div>
        <div className="overflow-x-auto max-h-[60vh] scrollbar-thin scrollbar-thumb-blue-200 scrollbar-track-blue-50">
          <table className="min-w-full text-sm border">
            <thead className="sticky top-0 bg-gray-50 z-10">
              <tr>
                <th className="px-2 py-2 border">Receipt #</th>
                <th className="px-2 py-2 border">Customer</th>
                <th className="px-2 py-2 border">Cashier</th>
                <th className="px-2 py-2 border">Date</th>
                <th className="px-2 py-2 border">Amount</th>
                <th className="px-2 py-2 border">Paid</th>
                <th className="px-2 py-2 border">Due</th>
                <th className="px-2 py-2 border">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-8">
                    Loading...
                  </td>
                </tr>
              ) : filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-gray-400">
                    No credit sales found for this period.
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-blue-50 transition">
                    <td className="border px-2 py-1 font-mono">
                      {sale.receipt_number}
                    </td>
                    <td className="border px-2 py-1">
                      {sale.customer_name || (
                        <span className="text-gray-400">Walk-in</span>
                      )}
                    </td>
                    <td className="border px-2 py-1">{sale.cashier}</td>
                    <td className="border px-2 py-1">
                      {new Date(sale.created_at).toLocaleString()}
                    </td>
                    <td className="border px-2 py-1 text-blue-700 font-bold">
                      KSH {sale.total_amount}
                    </td>
                    <td className="border px-2 py-1 text-green-700 font-bold">
                      KSH {sale.paid_amount}
                    </td>
                    <td className="border px-2 py-1 text-red-700 font-bold">
                      KSH {(sale.total_amount - sale.paid_amount).toFixed(2)}
                    </td>
                    <td className="border px-2 py-1">
                      {sale.paid_amount >= sale.total_amount ? (
                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-semibold">
                          Paid
                        </span>
                      ) : (
                        <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-semibold">
                          Unpaid
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default CreditSalesPeriod;
