import React, { useEffect, useState, useMemo } from "react";
import { TrendingUp, Search, Loader2 } from "lucide-react";
import { DatabaseService } from "../../../services/DatabaseService";

interface SalesRow {
  date: string;
  totalSales: number;
  totalItems: number;
  avgSale: number;
}

const SalesAnalysis: React.FC = () => {
  const [data, setData] = useState<SalesRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const db = DatabaseService.getInstance();
        // Daily sales: date, total sales, total items, avg sale
        const rows = await db.query(`
          SELECT 
            DATE(s.created_at) as date,
            COUNT(s.id) as totalSales,
            COALESCE(SUM(si.quantity), 0) as totalItems,
            CASE WHEN COUNT(s.id) > 0 THEN ROUND(AVG(s.total_amount), 2) ELSE 0 END as avgSale
          FROM sales s
          LEFT JOIN sale_items si ON s.id = si.sale_id
          GROUP BY DATE(s.created_at)
          ORDER BY date DESC
        `);
        setData(rows || []);
      } catch {
        setData([]);
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  const filtered = useMemo(() => {
    if (!search) return data;
    return data.filter((row) =>
      row.date?.toLowerCase().includes(search.toLowerCase())
    );
  }, [data, search]);

  // Summary
  const summary = useMemo(() => {
    return filtered.reduce(
      (acc, row) => {
        acc.totalSales += Number(row.totalSales) || 0;
        acc.totalItems += Number(row.totalItems) || 0;
        acc.avgSaleSum += Number(row.avgSale) || 0;
        return acc;
      },
      { totalSales: 0, totalItems: 0, avgSaleSum: 0 }
    );
  }, [filtered]);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2 flex items-center gap-2">
            <TrendingUp className="inline-block text-primary" size={28} />
            Sales Analysis
          </h1>
          <p className="text-gray-600">Detailed sales performance analysis</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              type="text"
              className="border rounded-lg pl-10 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Search date..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Search
              className="absolute left-2 top-2.5 text-gray-400"
              size={18}
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="mb-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-primary/5 rounded-lg p-4 text-center">
            <div className="text-xs text-gray-500">Total Sales</div>
            <div className="text-xl font-bold text-primary">
              {summary.totalSales.toLocaleString()}
            </div>
          </div>
          <div className="bg-primary/5 rounded-lg p-4 text-center">
            <div className="text-xs text-gray-500">Total Items Sold</div>
            <div className="text-xl font-bold text-primary">
              {summary.totalItems.toLocaleString()}
            </div>
          </div>
          <div className="bg-primary/5 rounded-lg p-4 text-center">
            <div className="text-xs text-gray-500">Avg Sale (per day)</div>
            <div className="text-xl font-bold text-primary">
              {filtered.length > 0
                ? `KSH ${(summary.avgSaleSum / filtered.length).toLocaleString(
                    undefined,
                    { maximumFractionDigits: 2 }
                  )}`
                : "-"}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[60vh] mt-4">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="animate-spin text-gray-400" size={32} />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center text-gray-500 py-12">
              No sales data found.
            </div>
          ) : (
            <table className="min-w-full text-sm text-gray-700">
              <thead className="bg-gray-50 sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold">Date</th>
                  <th className="px-4 py-2 text-right font-semibold">
                    # Sales
                  </th>
                  <th className="px-4 py-2 text-right font-semibold">
                    Total Items
                  </th>
                  <th className="px-4 py-2 text-right font-semibold">
                    Avg Sale
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row, idx) => (
                  <tr
                    key={row.date + idx}
                    className="even:bg-gray-50 hover:bg-primary/10 transition"
                  >
                    <td className="px-4 py-2 font-medium">{row.date}</td>
                    <td className="px-4 py-2 text-right">
                      {row.totalSales.toLocaleString()}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {row.totalItems.toLocaleString()}
                    </td>
                    <td className="px-4 py-2 text-right">
                      KSH{" "}
                      {row.avgSale.toLocaleString(undefined, {
                        maximumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default SalesAnalysis;
