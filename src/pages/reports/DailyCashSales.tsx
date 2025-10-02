import React, { useState } from "react";
import { Calendar, Search, Download } from "lucide-react";

const DailyCashSales: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [sales, setSales] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({
    total_transactions: 0,
    total_amount: 0,
    total_paid: 0,
    total_change: 0,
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
           WHERE DATE(s.created_at) = ? AND s.payment_method = 'cash'
           ORDER BY s.created_at DESC`,
          [selectedDate]
        );
        setSales(result || []);
        const sum = await window.electronAPI.query(
          `SELECT COUNT(*) as total_transactions, COALESCE(SUM(total_amount),0) as total_amount, COALESCE(SUM(paid_amount),0) as total_paid, COALESCE(SUM(change_amount),0) as total_change
           FROM sales WHERE DATE(created_at) = ? AND payment_method = 'cash'`,
          [selectedDate]
        );
        setSummary(
          sum[0] || {
            total_transactions: 0,
            total_amount: 0,
            total_paid: 0,
            total_change: 0,
          }
        );
      }
    } catch (e) {
      setSales([]);
      setSummary({
        total_transactions: 0,
        total_amount: 0,
        total_paid: 0,
        total_change: 0,
      });
    }
    setLoading(false);
  };

  React.useEffect(() => {
    loadSales();
    // eslint-disable-next-line
  }, [selectedDate]);

  const filteredSales = sales.filter(
    (s) =>
      search === "" ||
      (s.customer_name &&
        s.customer_name.toLowerCase().includes(search.toLowerCase())) ||
      (s.receipt_number &&
        s.receipt_number.toLowerCase().includes(search.toLowerCase())) ||
      (s.cashier && s.cashier.toLowerCase().includes(search.toLowerCase()))
  );

  const handleSearch = () => {
    if (filteredSales.length > 0) {
      const firstMatch = document.querySelector(
        `[data-sale-id="${filteredSales[0].id}"]`
      );
      if (firstMatch) {
        firstMatch.scrollIntoView({ behavior: "smooth", block: "center" });
        firstMatch.classList.add("bg-yellow-200");
        setTimeout(() => {
          firstMatch.classList.remove("bg-yellow-200");
        }, 2000);
      }
    }
  };

  const handleCustomerClick = (customerId: number) => {
    if (customerId) {
      window.location.href = `/customers/statement?customerId=${customerId}`;
    }
  };

  const handleReceiptClick = (saleId: number) => {
    // For now, just highlight the row. Could be extended to show receipt modal
    const receiptRow = document.querySelector(`[data-sale-id="${saleId}"]`);
    if (receiptRow) {
      receiptRow.classList.add("bg-blue-100");
      setTimeout(() => {
        receiptRow.classList.remove("bg-blue-100");
      }, 2000);
    }
  };

  // Export handler
  const handleExport = async () => {
    if (!window.electronAPI) return;
    const res = await window.electronAPI.invoke("export-report", {
      reportType: "sales",
      period: "day",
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
            Daily Cash Sales
          </h1>
          <p className="text-gray-600">View cash sales for a specific date</p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="text-blue-600" size={24} />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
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
            <div className="text-gray-500 text-xs uppercase">Total Amount</div>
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
            <div className="text-gray-500 text-xs uppercase">Total Change</div>
            <div className="text-2xl font-bold text-yellow-700">
              KSH {summary.total_change}
            </div>
          </div>
          <button
            className="ml-auto flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
            onClick={handleExport}
          >
            <Download size={18} /> Export
          </button>
        </div>
        <div className="flex items-center mb-4 gap-2">
          <div className="relative flex-1 md:flex-none md:w-1/3">
            <input
              type="text"
              placeholder="Search by customer, receipt, cashier..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSearch()}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg w-full focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <Search
              className="absolute left-2 top-2.5 text-gray-400"
              size={18}
            />
          </div>
          <button
            onClick={handleSearch}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition flex items-center gap-2"
          >
            <Search size={18} />
            Search
          </button>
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
                <th className="px-2 py-2 border">Change</th>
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
                    No cash sales found for this day.
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale) => (
                  <tr
                    key={sale.id}
                    data-sale-id={sale.id}
                    className="hover:bg-blue-50 transition cursor-pointer"
                  >
                    <td
                      className="border px-2 py-1 font-mono text-blue-600 hover:text-blue-800 cursor-pointer"
                      onClick={() => handleReceiptClick(sale.id)}
                    >
                      {sale.receipt_number}
                    </td>
                    <td
                      className="border px-2 py-1"
                      onClick={() =>
                        sale.customer_id &&
                        handleCustomerClick(sale.customer_id)
                      }
                    >
                      {sale.customer_name ? (
                        <span className="text-blue-600 hover:text-blue-800 cursor-pointer underline">
                          {sale.customer_name}
                        </span>
                      ) : (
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
                    <td className="border px-2 py-1 text-yellow-700 font-bold">
                      KSH {sale.change_amount}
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

export default DailyCashSales;
