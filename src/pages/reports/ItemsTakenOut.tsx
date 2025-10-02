import React, { useState, useEffect } from 'react';
import { TrendingDown, Search } from 'lucide-react';

type TakenOutItem = {
  id: number;
  item_name: string;
  quantity: number;
  taken_out_by: string;
  taken_out_at: string;
  reason: string;
};

const ItemsTakenOut: React.FC = () => {
  const today = new Date().toISOString().split('T')[0];
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [items, setItems] = useState<TakenOutItem[]>([]);
  const [summary, setSummary] = useState({ total_transactions: 0, total_quantity: 0 });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const loadItems = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(
          `SELECT t.*, p.name as item_name
           FROM items_taken_out t
           LEFT JOIN products p ON t.product_id = p.id
           WHERE DATE(t.taken_at) BETWEEN ? AND ?
           ORDER BY t.taken_at DESC`,
          [fromDate, toDate]
        );
        setItems(result || []);
        const sum = await window.electronAPI.query(
          `SELECT COUNT(*) as total_transactions, COALESCE(SUM(quantity),0) as total_quantity
           FROM items_taken_out
           WHERE DATE(taken_out_at) BETWEEN ? AND ?`,
          [fromDate, toDate]
        );
        setSummary(sum[0] || { total_transactions: 0, total_quantity: 0 });
      }
    } catch {
      setItems([]);
      setSummary({ total_transactions: 0, total_quantity: 0 });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadItems();
    // eslint-disable-next-line
  }, [fromDate, toDate]);

  const filteredItems = items.filter(i =>
    search === '' ||
    (i.item_name && i.item_name.toLowerCase().includes(search.toLowerCase())) ||
    (i.taken_out_by && i.taken_out_by.toLowerCase().includes(search.toLowerCase())) ||
    (i.reason && i.reason.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Items Taken Out</h1>
          <p className="text-gray-600">View items removed from inventory</p>
        </div>
        <div className="flex items-center gap-2">
          <TrendingDown className="text-red-600" size={24} />
          <input
            type="date"
            value={fromDate}
            onChange={e => setFromDate(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <span className="mx-2 text-gray-500">to</span>
          <input
            type="date"
            value={toDate}
            onChange={e => setToDate(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex flex-wrap gap-8 items-center justify-between mb-4">
          <div>
            <div className="text-gray-500 text-xs uppercase">Transactions</div>
            <div className="text-2xl font-bold">{summary.total_transactions}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Total Quantity</div>
            <div className="text-2xl font-bold text-red-700">{summary.total_quantity}</div>
          </div>
        </div>
        <div className="flex items-center mb-4">
          <div className="relative w-full md:w-1/3">
            <input
              type="text"
              placeholder="Search by item, taken out by, reason..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg w-full focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <Search className="absolute left-2 top-2.5 text-gray-400" size={18} />
          </div>
        </div>
        <div className="overflow-x-auto max-h-[60vh] scrollbar-thin scrollbar-thumb-red-200 scrollbar-track-red-50">
          <table className="min-w-full text-sm border">
            <thead className="sticky top-0 bg-gray-50 z-10">
              <tr>
                <th className="px-2 py-2 border">Item</th>
                <th className="px-2 py-2 border">Quantity</th>
                <th className="px-2 py-2 border">Taken Out By</th>
                <th className="px-2 py-2 border">Taken Out At</th>
                <th className="px-2 py-2 border">Reason</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-8">Loading...</td></tr>
              ) : filteredItems.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-8 text-gray-400">No items taken out found for this period.</td></tr>
              ) : filteredItems.map(item => (
                <tr key={item.id} className="hover:bg-red-50 transition">
                  <td className="border px-2 py-1">{item.item_name}</td>
                  <td className="border px-2 py-1 text-red-700 font-bold">{item.quantity}</td>
                  <td className="border px-2 py-1">{item.taken_out_by}</td>
                  <td className="border px-2 py-1">{new Date(item.taken_out_at).toLocaleString()}</td>
                  <td className="border px-2 py-1">{item.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ItemsTakenOut;