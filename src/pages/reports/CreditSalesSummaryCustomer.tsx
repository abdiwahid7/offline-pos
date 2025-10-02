import React, { useState, useEffect } from "react";
import { Users, Search, Download } from "lucide-react";
import { useNavigate } from "react-router-dom";

type CustomerSummary = {
  customer_id: number;
  customer_name: string;
  total_credit_sales: number;
  total_paid: number;
  total_due: number;
  transactions: number;
};

const CreditSalesSummaryCustomer: React.FC = () => {
  const navigate = useNavigate();
  const [summaries, setSummaries] = useState<CustomerSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [totals, setTotals] = useState({
    customers: 0,
    total_credit_sales: 0,
    total_paid: 0,
    total_due: 0,
    transactions: 0,
  });

  const loadSummary = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(
          `SELECT c.id as customer_id, c.name as customer_name,
                  COUNT(s.id) as transactions,
                  COALESCE(SUM(s.total_amount),0) as total_credit_sales,
                  COALESCE(SUM(s.paid_amount),0) as total_paid,
                  COALESCE(SUM(s.total_amount - s.paid_amount),0) as total_due
           FROM sales s
           LEFT JOIN customers c ON s.customer_id = c.id
           WHERE s.payment_method = 'credit'
           GROUP BY c.id, c.name
           ORDER BY total_credit_sales DESC`
        );
        setSummaries(result || []);
        // Calculate totals
        let total_credit_sales = 0,
          total_paid = 0,
          total_due = 0,
          transactions = 0;
        (result || []).forEach((row: CustomerSummary) => {
          total_credit_sales += Number(row.total_credit_sales);
          total_paid += Number(row.total_paid);
          total_due += Number(row.total_due);
          transactions += Number(row.transactions);
        });
        setTotals({
          customers: (result || []).length,
          total_credit_sales,
          total_paid,
          total_due,
          transactions,
        });
      }
    } catch {
      setSummaries([]);
      setTotals({
        customers: 0,
        total_credit_sales: 0,
        total_paid: 0,
        total_due: 0,
        transactions: 0,
      });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const filtered = summaries.filter(
    (s) =>
      search === "" ||
      (s.customer_name &&
        s.customer_name.toLowerCase().includes(search.toLowerCase()))
  );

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

  // Export handler
  const handleExport = async () => {
    if (!window.electronAPI) return;
    const res = await window.electronAPI.invoke("export-report", {
      reportType: "credit-sales-customers",
      period: "all",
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
            Credit Sales Summary By Customer
          </h1>
          <p className="text-gray-600">Summarized credit sales by customer</p>
        </div>
        <div className="flex items-center gap-2">
          <Users className="text-blue-600" size={24} />
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex flex-wrap gap-8 items-center justify-between mb-4">
          <div>
            <div className="text-gray-500 text-xs uppercase">Customers</div>
            <div className="text-2xl font-bold">{totals.customers}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">
              Total Credit Sales
            </div>
            <div className="text-2xl font-bold text-blue-700">
              KSH {totals.total_credit_sales}
            </div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Total Paid</div>
            <div className="text-2xl font-bold text-green-700">
              KSH {totals.total_paid}
            </div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Total Due</div>
            <div className="text-2xl font-bold text-red-700">
              KSH {totals.total_due}
            </div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Transactions</div>
            <div className="text-2xl font-bold">{totals.transactions}</div>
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
              placeholder="Search by customer name..."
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
                <th className="px-2 py-2 border">Transactions</th>
                <th className="px-2 py-2 border">Total Credit Sales</th>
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
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-gray-400">
                    No credit sales found.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr
                    key={row.customer_id}
                    className="hover:bg-blue-50 transition"
                  >
                    <td className="border px-2 py-1">
                      {row.customer_name ? (
                        row.customer_name
                      ) : (
                        <span className="text-gray-400">Unknown</span>
                      )}
                    </td>
                    <td className="border px-2 py-1">{row.transactions}</td>
                    <td className="border px-2 py-1 text-blue-700 font-bold">
                      KSH {row.total_credit_sales}
                    </td>
                    <td className="border px-2 py-1 text-green-700 font-bold">
                      KSH {row.total_paid}
                    </td>
                    <td className="border px-2 py-1 text-red-700 font-bold">
                      KSH {row.total_due}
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

export default CreditSalesSummaryCustomer;
