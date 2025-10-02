import React, { useState, useEffect } from "react";
import { AlertTriangle, Search } from "lucide-react";

type VoidedSale = {
  id: number;
  receipt_number: string;
  customer_name: string | null;
  cashier: string;
  voided_by: string;
  voided_at: string;
  total_amount: number;
  reason: string;
};

const VoidedSales: React.FC = () => {
  const today = new Date().toISOString().split("T")[0];
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [sales, setSales] = useState<VoidedSale[]>([]);
  const [summary, setSummary] = useState({
    total_transactions: 0,
    total_amount: 0,
  });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  const loadSales = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(
          `SELECT v.*, s.receipt_number, c.name as customer_name, u.username as cashier
           FROM voided_sales v
           LEFT JOIN sales s ON v.sale_id = s.id
           LEFT JOIN customers c ON s.customer_id = c.id
           LEFT JOIN users u ON s.user_id = u.id
           WHERE DATE(v.voided_at) BETWEEN ? AND ?
           ORDER BY v.voided_at DESC`,
          [fromDate, toDate]
        );
        setSales(result || []);
        const sum = await window.electronAPI.query(
          `SELECT COUNT(*) as total_transactions, COALESCE(SUM(s.total_amount),0) as total_amount
           FROM voided_sales v
           LEFT JOIN sales s ON v.sale_id = s.id
           WHERE DATE(v.voided_at) BETWEEN ? AND ?`,
          [fromDate, toDate]
        );
        setSummary(sum[0] || { total_transactions: 0, total_amount: 0 });
      }
    } catch {
      setSales([]);
      setSummary({ total_transactions: 0, total_amount: 0 });
    }
    setLoading(false);
  };

  useEffect(() => {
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
      (s.cashier && s.cashier.toLowerCase().includes(search.toLowerCase())) ||
      (s.voided_by &&
        s.voided_by.toLowerCase().includes(search.toLowerCase())) ||
      (s.reason && s.reason.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Voided Sales By Period
          </h1>
          <p className="text-gray-600">View voided sales for audit purposes</p>
        </div>
        <div className="flex items-center gap-2">
          <AlertTriangle className="text-yellow-600" size={24} />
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
            <div className="text-gray-500 text-xs uppercase">Transactions</div>
            <div className="text-2xl font-bold">
              {summary.total_transactions}
            </div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Total Amount</div>
            <div className="text-2xl font-bold text-yellow-700">
              KSH{summary.total_amount}
            </div>
          </div>
        </div>
        <div className="flex items-center mb-4">
          <div className="relative w-full md:w-1/3">
            <input
              type="text"
              placeholder="Search by customer, receipt, cashier, voided by, reason..."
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
        <div className="overflow-x-auto max-h-[60vh] scrollbar-thin scrollbar-thumb-yellow-200 scrollbar-track-yellow-50">
          <table className="min-w-full text-sm border">
            <thead className="sticky top-0 bg-gray-50 z-10">
              <tr>
                <th className="px-2 py-2 border">Receipt #</th>
                <th className="px-2 py-2 border">Customer</th>
                <th className="px-2 py-2 border">Cashier</th>
                <th className="px-2 py-2 border">Voided By</th>
                <th className="px-2 py-2 border">Voided At</th>
                <th className="px-2 py-2 border">Amount</th>
                <th className="px-2 py-2 border">Reason</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-8">
                    Loading...
                  </td>
                </tr>
              ) : filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-gray-400">
                    No voided sales found for this period.
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-yellow-50 transition">
                    <td className="border px-2 py-1 font-mono">
                      {sale.receipt_number}
                    </td>
                    <td className="border px-2 py-1">
                      {sale.customer_name || (
                        <span className="text-gray-400">Walk-in</span>
                      )}
                    </td>
                    <td className="border px-2 py-1">{sale.cashier}</td>
                    <td className="border px-2 py-1">{sale.voided_by}</td>
                    <td className="border px-2 py-1">
                      {new Date(sale.voided_at).toLocaleString()}
                    </td>
                    <td className="border px-2 py-1 text-yellow-700 font-bold">
                      KSH{sale.total_amount}
                    </td>
                    <td className="border px-2 py-1">{sale.reason}</td>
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

export default VoidedSales;
