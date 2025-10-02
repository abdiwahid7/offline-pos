import React, { useState, useEffect } from "react";
import { Truck, Search, Download } from "lucide-react";

type VendorSummary = {
  vendor_id: number;
  vendor_name: string;
  total_credit_sales: number;
  transactions: number;
};

const CreditSalesVendor: React.FC = () => {
  const [summaries, setSummaries] = useState<VendorSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [totals, setTotals] = useState({
    vendors: 0,
    total_credit_sales: 0,
    transactions: 0,
  });

  const loadSummary = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(
          `SELECT v.id as vendor_id, v.name as vendor_name,
                  COUNT(DISTINCT s.id) as transactions,
                  COALESCE(SUM(si.total_price),0) as total_credit_sales
           FROM sale_items si
           LEFT JOIN products p ON si.product_id = p.id
           LEFT JOIN suppliers v ON p.supplier_id = v.id
           LEFT JOIN sales s ON si.sale_id = s.id
           WHERE s.payment_method = 'credit'
           GROUP BY v.id, v.name
           ORDER BY total_credit_sales DESC`
        );
        setSummaries(result || []);
        // Calculate totals
        let total_credit_sales = 0,
          transactions = 0;
        (result || []).forEach((row: VendorSummary) => {
          total_credit_sales += Number(row.total_credit_sales);
          transactions += Number(row.transactions);
        });
        setTotals({
          vendors: (result || []).length,
          total_credit_sales,
          transactions,
        });
      }
    } catch {
      setSummaries([]);
      setTotals({ vendors: 0, total_credit_sales: 0, transactions: 0 });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const filtered = summaries.filter(
    (s) =>
      search === "" ||
      (s.vendor_name &&
        s.vendor_name.toLowerCase().includes(search.toLowerCase()))
  );

  // Export handler
  const handleExport = async () => {
    if (!window.electronAPI) return;
    const res = await window.electronAPI.invoke("export-report", {
      reportType: "credit-sales-vendors",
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
            Credit Sales By Vendor
          </h1>
          <p className="text-gray-600">View credit sales grouped by vendor</p>
        </div>
        <div className="flex items-center gap-2">
          <Truck className="text-blue-600" size={24} />
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex flex-wrap gap-8 items-center justify-between mb-4">
          <div>
            <div className="text-gray-500 text-xs uppercase">Vendors</div>
            <div className="text-2xl font-bold">{totals.vendors}</div>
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
              placeholder="Search by vendor name..."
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
                <th className="px-2 py-2 border">Vendor</th>
                <th className="px-2 py-2 border">Transactions</th>
                <th className="px-2 py-2 border">Total Credit Sales</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3} className="text-center py-8">
                    Loading...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={3} className="text-center py-8 text-gray-400">
                    No credit sales found.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr
                    key={row.vendor_id}
                    className="hover:bg-blue-50 transition"
                  >
                    <td className="border px-2 py-1">
                      {row.vendor_name ? (
                        row.vendor_name
                      ) : (
                        <span className="text-gray-400">Unknown</span>
                      )}
                    </td>
                    <td className="border px-2 py-1">{row.transactions}</td>
                    <td className="border px-2 py-1 text-blue-700 font-bold">
                      KSH {row.total_credit_sales}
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

export default CreditSalesVendor;
