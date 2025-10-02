import React, { useEffect, useState, useMemo } from "react";
import { User, Search, Loader2 } from "lucide-react";
import { DatabaseService } from "../../services/DatabaseService";

interface PurchasesByCashierRow {
  cashier: string;
  totalPurchases: number;
  totalItems: number;
  totalAmount: number;
}

const PurchasesCashier: React.FC = () => {
  const [data, setData] = useState<PurchasesByCashierRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Query: group purchases by cashier (user)
        const db = DatabaseService.getInstance();
        const rows = await db.query(`
          SELECT 
            COALESCE(u.name, p.created_by) as cashier,
            COUNT(DISTINCT p.id) as totalPurchases,
            COALESCE(SUM(pi.quantity), 0) as totalItems,
            COALESCE(SUM(p.total_amount), 0) as totalAmount
          FROM purchases p
          LEFT JOIN users u ON p.created_by = u.id OR p.created_by = u.username
          LEFT JOIN purchase_items pi ON p.id = pi.purchase_id
          GROUP BY cashier
          ORDER BY totalAmount DESC
        `);
        setData(rows || []);
      } catch (e) {
        setData([]);
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  const filtered = useMemo(() => {
    if (!search) return data;
    return data.filter((row) =>
      row.cashier?.toLowerCase().includes(search.toLowerCase())
    );
  }, [data, search]);

  // Summary
  const summary = useMemo(() => {
    return filtered.reduce(
      (acc, row) => {
        acc.totalPurchases += Number(row.totalPurchases) || 0;
        acc.totalItems += Number(row.totalItems) || 0;
        acc.totalAmount += Number(row.totalAmount) || 0;
        return acc;
      },
      { totalPurchases: 0, totalItems: 0, totalAmount: 0 }
    );
  }, [filtered]);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2 flex items-center gap-2">
            <User className="inline-block text-primary" size={28} />
            Item Purchases By Cashier
          </h1>
          <p className="text-gray-600">View purchases grouped by cashier</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              type="text"
              className="border rounded-lg pl-10 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Search cashier..."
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
            <div className="text-xs text-gray-500">Total Purchases</div>
            <div className="text-xl font-bold text-primary">
              {summary.totalPurchases.toLocaleString()}
            </div>
          </div>
          <div className="bg-primary/5 rounded-lg p-4 text-center">
            <div className="text-xs text-gray-500">Total Items Purchased</div>
            <div className="text-xl font-bold text-primary">
              {summary.totalItems.toLocaleString()}
            </div>
          </div>
          <div className="bg-primary/5 rounded-lg p-4 text-center">
            <div className="text-xs text-gray-500">Total Amount</div>
            <div className="text-xl font-bold text-primary">{`KSH${summary.totalAmount.toLocaleString()}`}</div>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[60vh] mt-4">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="animate-spin text-gray-400" size={32} />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center text-gray-500 py-12">
              No purchases found.
            </div>
          ) : (
            <table className="min-w-full text-sm text-gray-700">
              <thead className="bg-gray-50 sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold">Cashier</th>
                  <th className="px-4 py-2 text-right font-semibold">
                    # Purchases
                  </th>
                  <th className="px-4 py-2 text-right font-semibold">
                    Total Items
                  </th>
                  <th className="px-4 py-2 text-right font-semibold">
                    Total Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row, idx) => (
                  <tr
                    key={row.cashier + idx}
                    className="even:bg-gray-50 hover:bg-primary/10 transition"
                  >
                    <td className="px-4 py-2 font-medium">{row.cashier}</td>
                    <td className="px-4 py-2 text-right">
                      {row.totalPurchases.toLocaleString()}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {row.totalItems.toLocaleString()}
                    </td>
                    <td className="px-4 py-2 text-right">{`KSH${row.totalAmount.toLocaleString()}`}</td>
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

export default PurchasesCashier;
