import React, { useState, useEffect } from "react";
import { RotateCcw, Search } from "lucide-react";

type SummaryRow = {
  day: string;
  total_sales: number;
  total_returns: number;
  net_sales: number;
};

const SalesReturnsSummary: React.FC = () => {
  const [rows, setRows] = useState<SummaryRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [summary, setSummary] = useState({
    total_days: 0,
    total_sales: 0,
    total_returns: 0,
    net_sales: 0,
  });

  const loadSummary = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(
          `SELECT d.day,
                  COALESCE(SUM(s.total_amount),0) as total_sales,
                  COALESCE(SUM(r.total_amount),0) as total_returns,
                  COALESCE(SUM(s.total_amount),0) - COALESCE(SUM(r.total_amount),0) as net_sales
           FROM (
             SELECT DATE(created_at) as day FROM sales
             UNION
             SELECT DATE(created_at) as day FROM sales_returns
           ) d
           LEFT JOIN sales s ON DATE(s.created_at) = d.day
           LEFT JOIN sales_returns r ON DATE(r.created_at) = d.day
           GROUP BY d.day
           ORDER BY d.day DESC`
        );
        setRows(result || []);
        // Calculate summary
        let total_sales = 0,
          total_returns = 0,
          net_sales = 0;
        (result || []).forEach((row: SummaryRow) => {
          total_sales += Number(row.total_sales);
          total_returns += Number(row.total_returns);
          net_sales += Number(row.net_sales);
        });
        setSummary({
          total_days: (result || []).length,
          total_sales,
          total_returns,
          net_sales,
        });
      }
    } catch {
      setRows([]);
      setSummary({
        total_days: 0,
        total_sales: 0,
        total_returns: 0,
        net_sales: 0,
      });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const filteredRows = rows.filter(
    (r) => search === "" || r.day.includes(search)
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Summary of Sales and Returns
          </h1>
          <p className="text-gray-600">Combined view of sales and returns</p>
        </div>
        <div className="flex items-center gap-2">
          <RotateCcw className="text-blue-600" size={24} />
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex flex-wrap gap-8 items-center justify-between mb-4">
          <div>
            <div className="text-gray-500 text-xs uppercase">Days</div>
            <div className="text-2xl font-bold">{summary.total_days}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Total Sales</div>
            <div className="text-2xl font-bold text-blue-700">
              KSH{summary.total_sales}
            </div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Total Returns</div>
            <div className="text-2xl font-bold text-red-700">
              KSH{summary.total_returns}
            </div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Net Sales</div>
            <div className="text-2xl font-bold text-green-700">
              KSH{summary.net_sales}
            </div>
          </div>
        </div>
        <div className="flex items-center mb-4">
          <div className="relative w-full md:w-1/3">
            <input
              type="text"
              placeholder="Search by date (YYYY-MM-DD)..."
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
                <th className="px-2 py-2 border">Date</th>
                <th className="px-2 py-2 border">Total Sales</th>
                <th className="px-2 py-2 border">Total Returns</th>
                <th className="px-2 py-2 border">Net Sales</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="text-center py-8">
                    Loading...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-8 text-gray-400">
                    No sales/returns found.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.day} className="hover:bg-blue-50 transition">
                    <td className="border px-2 py-1 font-mono">{row.day}</td>
                    <td className="border px-2 py-1 text-blue-700 font-bold">
                      KSH{row.total_sales}
                    </td>
                    <td className="border px-2 py-1 text-red-700 font-bold">
                      KSH{row.total_returns}
                    </td>
                    <td className="border px-2 py-1 text-green-700 font-bold">
                      KSH{row.net_sales}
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

export default SalesReturnsSummary;
