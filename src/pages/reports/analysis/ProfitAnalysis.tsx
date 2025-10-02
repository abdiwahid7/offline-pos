import React, { useEffect, useState, useMemo } from "react";
import { DollarSign, Search, Loader2 } from "lucide-react";
import { DatabaseService } from "../../../services/DatabaseService";

interface ProfitRow {
  name: string;
  sold_quantity: number;
  revenue: number;
  cost: number;
  profit: number;
  margin: number;
}

const ProfitAnalysis: React.FC = () => {
  const [data, setData] = useState<ProfitRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const db = DatabaseService.getInstance();
        // For each product: sold quantity, revenue, cost, profit, margin
        const rows = await db.query(`
          SELECT 
            p.name,
            COALESCE(SUM(si.quantity), 0) as sold_quantity,
            COALESCE(SUM(si.total_price), 0) as revenue,
            COALESCE(SUM(si.quantity * p.buying_price), 0) as cost,
            COALESCE(SUM(si.total_price - (si.quantity * p.buying_price)), 0) as profit,
            CASE WHEN SUM(si.total_price) > 0 THEN ROUND(100.0 * (SUM(si.total_price - (si.quantity * p.buying_price)))/SUM(si.total_price), 2) ELSE 0 END as margin
          FROM sale_items si
          JOIN products p ON si.product_id = p.id
          GROUP BY p.id
          ORDER BY profit DESC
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
      row.name?.toLowerCase().includes(search.toLowerCase())
    );
  }, [data, search]);

  // Summary
  const summary = useMemo(() => {
    return filtered.reduce(
      (acc, row) => {
        acc.sold_quantity += Number(row.sold_quantity) || 0;
        acc.revenue += Number(row.revenue) || 0;
        acc.cost += Number(row.cost) || 0;
        acc.profit += Number(row.profit) || 0;
        return acc;
      },
      { sold_quantity: 0, revenue: 0, cost: 0, profit: 0 }
    );
  }, [filtered]);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2 flex items-center gap-2">
            <DollarSign className="inline-block text-primary" size={28} />
            Profit Analysis
          </h1>
          <p className="text-gray-600">Detailed profit and margin analysis</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              type="text"
              className="border rounded-lg pl-10 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Search product..."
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
        <div className="mb-4 grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-primary/5 rounded-lg p-4 text-center">
            <div className="text-xs text-gray-500">Total Sold</div>
            <div className="text-xl font-bold text-primary">
              {summary.sold_quantity.toLocaleString()}
            </div>
          </div>
          <div className="bg-primary/5 rounded-lg p-4 text-center">
            <div className="text-xs text-gray-500">Total Revenue</div>
            <div className="text-xl font-bold text-primary">
              KSH{" "}
              {summary.revenue.toLocaleString(undefined, {
                maximumFractionDigits: 2,
              })}
            </div>
          </div>
          <div className="bg-primary/5 rounded-lg p-4 text-center">
            <div className="text-xs text-gray-500">Total Cost</div>
            <div className="text-xl font-bold text-primary">
              KSH{" "}
              {summary.cost.toLocaleString(undefined, {
                maximumFractionDigits: 2,
              })}
            </div>
          </div>
          <div className="bg-primary/5 rounded-lg p-4 text-center">
            <div className="text-xs text-gray-500">Total Profit</div>
            <div className="text-xl font-bold text-primary">
              KSH{" "}
              {summary.profit.toLocaleString(undefined, {
                maximumFractionDigits: 2,
              })}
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
              No profit data found.
            </div>
          ) : (
            <table className="min-w-full text-sm text-gray-700">
              <thead className="bg-gray-50 sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold">Product</th>
                  <th className="px-4 py-2 text-right font-semibold">
                    Sold Qty
                  </th>
                  <th className="px-4 py-2 text-right font-semibold">
                    Revenue
                  </th>
                  <th className="px-4 py-2 text-right font-semibold">Cost</th>
                  <th className="px-4 py-2 text-right font-semibold">Profit</th>
                  <th className="px-4 py-2 text-right font-semibold">
                    Margin (%)
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row, idx) => (
                  <tr
                    key={row.name + idx}
                    className="even:bg-gray-50 hover:bg-primary/10 transition"
                  >
                    <td className="px-4 py-2 font-medium">{row.name}</td>
                    <td className="px-4 py-2 text-right">
                      {row.sold_quantity.toLocaleString()}
                    </td>
                    <td className="px-4 py-2 text-right">
                      KSH{" "}
                      {row.revenue.toLocaleString(undefined, {
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-4 py-2 text-right">
                      KSH{" "}
                      {row.cost.toLocaleString(undefined, {
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-4 py-2 text-right">
                      KSH{" "}
                      {row.profit.toLocaleString(undefined, {
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {row.margin.toLocaleString(undefined, {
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

export default ProfitAnalysis;
