import React, { useEffect, useState, useMemo } from "react";
import { Package, Search, Download } from "lucide-react";
import { DatabaseService } from "../../services/DatabaseService";

interface CashSalesItemRow {
  name: string;
  sold_quantity: number;
  total_amount: number;
}

const CashSalesItem: React.FC = () => {
  const [data, setData] = useState<CashSalesItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const db = DatabaseService.getInstance();
        const rows = await db.query(`
          SELECT p.name, COALESCE(SUM(si.quantity), 0) as sold_quantity, COALESCE(SUM(si.total_price), 0) as total_amount
          FROM sale_items si
          JOIN products p ON si.product_id = p.id
          JOIN sales s ON si.sale_id = s.id
          WHERE s.payment_method = 'cash'
          GROUP BY p.id
          ORDER BY total_amount DESC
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
      row.name?.toLowerCase().includes(search.toLowerCase())
    );
  }, [data, search]);

  // Summary
  const summary = useMemo(() => {
    return filtered.reduce(
      (acc, row) => {
        acc.sold_quantity += Number(row.sold_quantity) || 0;
        acc.total_amount += Number(row.total_amount) || 0;
        return acc;
      },
      { sold_quantity: 0, total_amount: 0 }
    );
  }, [filtered]);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2 flex items-center gap-2">
            <Package className="inline-block text-primary" size={28} />
            Cash Sales Summary By Item
          </h1>
          <p className="text-gray-600">View cash sales grouped by product</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition">
            <Download size={18} /> Export
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex flex-wrap gap-8 items-center justify-between mb-4">
          <div>
            <div className="text-gray-500 text-xs uppercase">Total Sold</div>
            <div className="text-2xl font-bold">{summary.sold_quantity}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Total Amount</div>
            <div className="text-2xl font-bold text-blue-700">
              KSH {summary.total_amount}
            </div>
          </div>
        </div>
        <div className="flex items-center mb-4">
          <div className="relative w-full md:w-1/3">
            <input
              type="text"
              placeholder="Search by product..."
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
                <th className="px-2 py-2 border">Product</th>
                <th className="px-2 py-2 border">Sold Qty</th>
                <th className="px-2 py-2 border">Total Amount</th>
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
                    No cash sales found.
                  </td>
                </tr>
              ) : (
                filtered.map((row, idx) => (
                  <tr
                    key={row.name + idx}
                    className="hover:bg-blue-50 transition"
                  >
                    <td className="border px-2 py-1 font-medium">{row.name}</td>
                    <td className="border px-2 py-1 text-right">
                      {row.sold_quantity.toLocaleString()}
                    </td>
                    <td className="border px-2 py-1 text-blue-700 font-bold">
                      KSH {row.total_amount}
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

export default CashSalesItem;
