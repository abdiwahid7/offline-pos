import React, { useState, useEffect } from "react";
import { Truck, Search, Filter } from "lucide-react";

type VendorSummary = {
  vendor_id: number;
  vendor_name: string;
  total_cash_sales: number;
  total_credit_sales: number;
  total_sales: number;
  transactions: number;
};

const CombinedSalesVendor: React.FC = () => {
  const [summaries, setSummaries] = useState<VendorSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"all" | "cash" | "credit">(
    "all"
  );
  const [totals, setTotals] = useState({
    vendors: 0,
    total_cash_sales: 0,
    total_credit_sales: 0,
    total_sales: 0,
    transactions: 0,
  });

  const loadSummary = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(
          `SELECT s.id as vendor_id, COALESCE(NULLIF(s.name, ''), 'Unknown Vendor') as vendor_name,
      COUNT(DISTINCT sa.id) as transactions,
      COALESCE(SUM(CASE WHEN sa.payment_method = 'cash' THEN si.total_price ELSE 0 END), 0) as total_cash_sales,
      COALESCE(SUM(CASE WHEN sa.payment_method = 'credit' THEN si.total_price ELSE 0 END), 0) as total_credit_sales,
      COALESCE(SUM(si.total_price), 0) as total_sales
     FROM sale_items si
     LEFT JOIN products p ON si.product_id = p.id
     LEFT JOIN suppliers s ON p.supplier_id = s.id
     LEFT JOIN sales sa ON si.sale_id = sa.id
     GROUP BY s.id, vendor_name
     ORDER BY total_sales DESC`
        );
        setSummaries(result || []);
        // Calculate totals
        let total_cash_sales = 0,
          total_credit_sales = 0,
          total_sales = 0,
          transactions = 0;
        (result || []).forEach((row: VendorSummary) => {
          total_cash_sales += Number(row.total_cash_sales);
          total_credit_sales += Number(row.total_credit_sales);
          total_sales += Number(row.total_sales);
          transactions += Number(row.transactions);
        });
        setTotals({
          vendors: (result || []).length,
          total_cash_sales,
          total_credit_sales,
          total_sales,
          transactions,
        });
      }
    } catch {
      setSummaries([]);
      setTotals({
        vendors: 0,
        total_cash_sales: 0,
        total_credit_sales: 0,
        total_sales: 0,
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
      (search === "" ||
        (s.vendor_name &&
          s.vendor_name.toLowerCase().includes(search.toLowerCase()))) &&
      (filterType === "all" ||
        (filterType === "cash" && s.total_cash_sales > 0) ||
        (filterType === "credit" && s.total_credit_sales > 0))
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Combined Sales By Vendor
          </h1>
          <p className="text-gray-600">
            View combined cash and credit sales grouped by vendor
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Truck className="text-blue-600" size={24} />
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex flex-wrap gap-8 items-center justify-between">
          <div>
            <div className="text-gray-500 text-xs uppercase">Vendors</div>
            <div className="text-2xl font-bold">{totals.vendors}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">
              Total Cash Sales
            </div>
            <div className="text-2xl font-bold text-green-600">
              {`KSH${totals.total_cash_sales.toFixed(2)}`}
            </div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">
              Total Credit Sales
            </div>
            <div className="text-2xl font-bold text-purple-600">
              {`KSH${totals.total_credit_sales.toFixed(2)}`}
            </div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Total Sales</div>
            <div className="text-2xl font-bold text-blue-700">
              {`KSH${totals.total_sales.toFixed(2)}`}
            </div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Transactions</div>
            <div className="text-2xl font-bold">{totals.transactions}</div>
          </div>
        </div>
        <div className="flex items-center mt-4 space-x-4">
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
          <div className="flex items-center space-x-2">
            <Filter className="text-gray-600" size={20} />
            <select
              value={filterType}
              onChange={(e) =>
                setFilterType(e.target.value as "all" | "cash" | "credit")
              }
              className="border border-gray-300 rounded-lg py-2 px-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Sales</option>
              <option value="cash">Cash Sales Only</option>
              <option value="credit">Credit Sales Only</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto max-h-[60vh] scrollbar-thin scrollbar-thumb-blue-200 scrollbar-track-blue-50 mt-6">
          <table className="min-w-full text-sm border">
            <thead className="sticky top-0 bg-gray-50 z-10">
              <tr>
                <th className="px-2 py-2 border">Vendor</th>
                <th className="px-2 py-2 border">Transactions</th>
                <th className="px-2 py-2 border">Cash Sales</th>
                <th className="px-2 py-2 border">Credit Sales</th>
                <th className="px-2 py-2 border">Total Sales</th>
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
                    No sales found.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr
                    key={row.vendor_id}
                    className="hover:bg-blue-50 transition"
                  >
                    <td className="border px-2 py-1">
                      {row.vendor_name || (
                        <span className="text-gray-400">Unknown</span>
                      )}
                    </td>
                    <td className="border px-2 py-1">{row.transactions}</td>
                    <td className="border px-2 py-1 text-green-600 font-bold">
                      {`KSH${row.total_cash_sales.toFixed(2)}`}
                    </td>
                    <td className="border px-2 py-1 text-purple-600 font-bold">
                      {`KSH${row.total_credit_sales.toFixed(2)}`}
                    </td>
                    <td className="border px-2 py-1 text-blue-700 font-bold">
                      {`KSH${row.total_sales.toFixed(2)}`}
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

export default CombinedSalesVendor;
