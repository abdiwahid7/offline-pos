import React, { useEffect, useState, useMemo } from "react";
import { Users, Search, Loader2 } from "lucide-react";
import { DatabaseService } from "../../../services/DatabaseService";

interface CustomerRow {
  name: string;
  totalSpent: number;
  visits: number;
  loyalty_points: number;
}

const CustomerAnalysis: React.FC = () => {
  const [data, setData] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const db = DatabaseService.getInstance();
        const rows = await db.query(`
          SELECT c.name, COALESCE(SUM(s.total_amount), 0) as totalSpent, COUNT(s.id) as visits, c.loyalty_points
          FROM customers c
          LEFT JOIN sales s ON c.id = s.customer_id
          GROUP BY c.id
          ORDER BY totalSpent DESC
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
        acc.totalSpent += Number(row.totalSpent) || 0;
        acc.visits += Number(row.visits) || 0;
        acc.loyalty_points += Number(row.loyalty_points) || 0;
        return acc;
      },
      { totalSpent: 0, visits: 0, loyalty_points: 0 }
    );
  }, [filtered]);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2 flex items-center gap-2">
            <Users className="inline-block text-primary" size={28} />
            Customer Analysis
          </h1>
          <p className="text-gray-600">Detailed customer behavior analysis</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              type="text"
              className="border rounded-lg pl-10 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Search customer..."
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
            <div className="text-xs text-gray-500">Total Spent</div>
            <div className="text-xl font-bold text-primary">
              KSH{" "}
              {summary.totalSpent.toLocaleString(undefined, {
                maximumFractionDigits: 2,
              })}
            </div>
          </div>
          <div className="bg-primary/5 rounded-lg p-4 text-center">
            <div className="text-xs text-gray-500">Total Visits</div>
            <div className="text-xl font-bold text-primary">
              {summary.visits.toLocaleString()}
            </div>
          </div>
          <div className="bg-primary/5 rounded-lg p-4 text-center">
            <div className="text-xs text-gray-500">Total Loyalty Points</div>
            <div className="text-xl font-bold text-primary">
              {summary.loyalty_points.toLocaleString()}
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
              No customers found.
            </div>
          ) : (
            <table className="min-w-full text-sm text-gray-700">
              <thead className="bg-gray-50 sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold">
                    Customer
                  </th>
                  <th className="px-4 py-2 text-right font-semibold">
                    Total Spent
                  </th>
                  <th className="px-4 py-2 text-right font-semibold">Visits</th>
                  <th className="px-4 py-2 text-right font-semibold">
                    Loyalty Points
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
                      KSH{" "}
                      {row.totalSpent.toLocaleString(undefined, {
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {row.visits.toLocaleString()}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {row.loyalty_points.toLocaleString()}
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

export default CustomerAnalysis;
