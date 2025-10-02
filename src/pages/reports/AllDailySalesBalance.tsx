import React, { useState, useEffect } from 'react';
import { Scale, Search } from 'lucide-react';

type DailyBalance = {
  day: string;
  total_sales: number;
  total_items_sold: number;
  total_balance: number;
};

const AllDailySalesBalance: React.FC = () => {
  const [rows, setRows] = useState<DailyBalance[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [summary, setSummary] = useState({ total_days: 0, total_sales: 0, total_items_sold: 0, total_balance: 0 });

  const loadRows = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        // Get daily sales and item balance
        const result = await window.electronAPI.query(
          `SELECT d.day,
                  COALESCE(SUM(s.total_amount),0) as total_sales,
                  COALESCE(SUM(si.quantity),0) as total_items_sold,
                  COALESCE((SELECT SUM(stock_quantity) FROM products),0) as total_balance
           FROM (
             SELECT DATE(created_at) as day FROM sales
           ) d
           LEFT JOIN sales s ON DATE(s.created_at) = d.day
           LEFT JOIN sale_items si ON si.sale_id = s.id
           GROUP BY d.day
           ORDER BY d.day DESC`
        );
        setRows(result || []);
        // Calculate summary
        let total_sales = 0, total_items_sold = 0, total_balance = 0;
        (result || []).forEach((row: DailyBalance) => {
          total_sales += Number(row.total_sales);
          total_items_sold += Number(row.total_items_sold);
          total_balance = Number(row.total_balance); // last day's balance
        });
        setSummary({
          total_days: (result || []).length,
          total_sales,
          total_items_sold,
          total_balance,
        });
      }
    } catch {
      setRows([]);
      setSummary({ total_days: 0, total_sales: 0, total_items_sold: 0, total_balance: 0 });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadRows();
  }, []);

  const filteredRows = rows.filter(r =>
    search === '' || r.day.includes(search)
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">All Daily Sales and Item Balance</h1>
          <p className="text-gray-600">View daily sales with inventory balance changes</p>
        </div>
        <div className="flex items-center gap-2">
          <Scale className="text-blue-600" size={24} />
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
            <div className="text-2xl font-bold text-blue-700">${summary.total_sales}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Total Items Sold</div>
            <div className="text-2xl font-bold">{summary.total_items_sold}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Current Inventory Balance</div>
            <div className="text-2xl font-bold text-green-700">{summary.total_balance}</div>
          </div>
        </div>
        <div className="flex items-center mb-4">
          <div className="relative w-full md:w-1/3">
            <input
              type="text"
              placeholder="Search by date (YYYY-MM-DD)..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg w-full focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <Search className="absolute left-2 top-2.5 text-gray-400" size={18} />
          </div>
        </div>
        <div className="overflow-x-auto max-h-[60vh] scrollbar-thin scrollbar-thumb-blue-200 scrollbar-track-blue-50">
          <table className="min-w-full text-sm border">
            <thead className="sticky top-0 bg-gray-50 z-10">
              <tr>
                <th className="px-2 py-2 border">Date</th>
                <th className="px-2 py-2 border">Total Sales</th>
                <th className="px-2 py-2 border">Items Sold</th>
                <th className="px-2 py-2 border">Inventory Balance</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="text-center py-8">Loading...</td></tr>
              ) : filteredRows.length === 0 ? (
                <tr><td colSpan={4} className="text-center py-8 text-gray-400">No sales/balance data found.</td></tr>
              ) : filteredRows.map(row => (
                <tr key={row.day} className="hover:bg-blue-50 transition">
                  <td className="border px-2 py-1 font-mono">{row.day}</td>
                  <td className="border px-2 py-1 text-blue-700 font-bold">${row.total_sales}</td>
                  <td className="border px-2 py-1">{row.total_items_sold}</td>
                  <td className="border px-2 py-1 text-green-700 font-bold">{row.total_balance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AllDailySalesBalance;