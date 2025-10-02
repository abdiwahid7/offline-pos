import React, { useState } from "react";
import { Users, Search, Download } from "lucide-react";
import { useNavigate } from "react-router-dom";

const CreditSalesCustomer: React.FC = () => {
  const navigate = useNavigate();
  const today = new Date().toISOString().split("T")[0];
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [sales, setSales] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({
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
        // Group by customer, only credit sales
        const result = await window.electronAPI.query(
          `SELECT c.id as customer_id, c.name as customer_name, COUNT(s.id) as num_sales, COALESCE(SUM(s.total_amount),0) as total_amount, COALESCE(SUM(s.paid_amount),0) as total_paid, COALESCE(SUM(s.total_amount - s.paid_amount),0) as total_due
           FROM sales s
           LEFT JOIN customers c ON s.customer_id = c.id
           WHERE DATE(s.created_at) BETWEEN ? AND ? AND s.payment_method = 'credit'
           GROUP BY c.id, c.name
           ORDER BY total_due DESC`,
          [fromDate, toDate]
        );
        setSales(result || []);
        // Summary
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
    } catch (e) {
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
        s.customer_name.toLowerCase().includes(search.toLowerCase()))
  );

  // Export handler
  const handleExport = async () => {
    if (!window.electronAPI) return;
    const res = await window.electronAPI.invoke("export-report", {
      reportType: "customers",
      period: "period",
    });
    if (res.success) {
      alert("Report exported successfully to: " + res.filePath);
    } else {
      alert("Export failed: " + (res.message || "Unknown error"));
    }
  };

  // Search handler
  const handleSearch = async () => {
    if (!search.trim()) return;
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(
          "SELECT id FROM customers WHERE name = ?",
          [search.trim()]
        );
        if (result && result.length > 0) {
          navigate("/customers/statement?customerId=" + result[0].id);
        } else {
          alert("Customer not found");
        }
      }
    } catch (error) {
      console.error("Error searching customer:", error);
      alert("Error searching customer");
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Credit Sales By Customer
          </h1>
          <p className="text-gray-600">View credit sales grouped by customer</p>
        </div>
        <div className="flex items-center gap-2">
          <Users className="text-blue-600" size={24} />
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
              Total Customers
            </div>
            <div className="text-2xl font-bold">{sales.length}</div>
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
              placeholder="Search by customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg w-full focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <Search
              className="absolute left-2 top-2.5 text-gray-400"
              size={18}
            />
          </div>
          <button
            className="ml-2 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition"
            onClick={handleSearch}
          >
            Go to Customer
          </button>
        </div>
        <div className="overflow-x-auto max-h-[60vh] scrollbar-thin scrollbar-thumb-blue-200 scrollbar-track-blue-50">
          <table className="min-w-full text-sm border">
            <thead className="sticky top-0 bg-gray-50 z-10">
              <tr>
                <th className="px-2 py-2 border">Customer</th>
                <th className="px-2 py-2 border"># Sales</th>
                <th className="px-2 py-2 border">Total Credit</th>
                <th className="px-2 py-2 border">Total Paid</th>
                <th className="px-2 py-2 border">Total Due</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-8">
                    Loading...
                  </td>
                </tr>
              ) : filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-gray-400">
                    No credit sales found for this period.
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale) => (
                  <tr
                    key={sale.customer_id}
                    className="hover:bg-blue-50 transition"
                  >
                    <td className="border px-2 py-1">{sale.customer_name}</td>
                    <td className="border px-2 py-1 text-center">
                      {sale.num_sales}
                    </td>
                    <td className="border px-2 py-1 text-blue-700 font-bold">
                      KSH {sale.total_amount}
                    </td>
                    <td className="border px-2 py-1 text-green-700 font-bold">
                      KSH {sale.total_paid}
                    </td>
                    <td className="border px-2 py-1 text-red-700 font-bold">
                      KSH {sale.total_due}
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

export default CreditSalesCustomer;
