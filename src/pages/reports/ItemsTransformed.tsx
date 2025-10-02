import React, { useState, useEffect } from 'react';
import { RotateCcw, Search } from 'lucide-react';

type Transformation = {
  id: number;
  from_item: string;
  to_item: string;
  quantity: number;
  transformed_by: string;
  transformed_at: string;
  note: string;
};

const ItemsTransformed: React.FC = () => {
  const today = new Date().toISOString().split('T')[0];
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [transformations, setTransformations] = useState<Transformation[]>([]);
  const [summary, setSummary] = useState({ total_transactions: 0, total_quantity: 0 });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const loadTransformations = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(
          `SELECT t.*, p1.name as from_item, p2.name as to_item
           FROM items_transformed t
           LEFT JOIN products p1 ON t.from_product_id = p1.id
           LEFT JOIN products p2 ON t.to_product_id = p2.id
           WHERE DATE(t.transformed_at) BETWEEN ? AND ?
           ORDER BY t.transformed_at DESC`,
          [fromDate, toDate]
        );
        setTransformations(result || []);
        const sum = await window.electronAPI.query(
          `SELECT COUNT(*) as total_transactions, COALESCE(SUM(quantity),0) as total_quantity
           FROM items_transformed
           WHERE DATE(transformed_at) BETWEEN ? AND ?`,
          [fromDate, toDate]
        );
        setSummary(sum[0] || { total_transactions: 0, total_quantity: 0 });
      }
    } catch {
      setTransformations([]);
      setSummary({ total_transactions: 0, total_quantity: 0 });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadTransformations();
    // eslint-disable-next-line
  }, [fromDate, toDate]);

  const filteredTransformations = transformations.filter(t =>
    search === '' ||
    (t.from_item && t.from_item.toLowerCase().includes(search.toLowerCase())) ||
    (t.to_item && t.to_item.toLowerCase().includes(search.toLowerCase())) ||
    (t.transformed_by && t.transformed_by.toLowerCase().includes(search.toLowerCase())) ||
    (t.note && t.note.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Items Transformed</h1>
          <p className="text-gray-600">View inventory transformations</p>
        </div>
        <div className="flex items-center gap-2">
          <RotateCcw className="text-blue-600" size={24} />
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
            <div className="text-2xl font-bold text-blue-700">{summary.total_quantity}</div>
          </div>
        </div>
        <div className="flex items-center mb-4">
          <div className="relative w-full md:w-1/3">
            <input
              type="text"
              placeholder="Search by from item, to item, transformed by, note..."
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
                <th className="px-2 py-2 border">From Item</th>
                <th className="px-2 py-2 border">To Item</th>
                <th className="px-2 py-2 border">Quantity</th>
                <th className="px-2 py-2 border">Transformed By</th>
                <th className="px-2 py-2 border">Transformed At</th>
                <th className="px-2 py-2 border">Note</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-8">Loading...</td></tr>
              ) : filteredTransformations.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8 text-gray-400">No items transformed found for this period.</td></tr>
              ) : filteredTransformations.map(t => (
                <tr key={t.id} className="hover:bg-blue-50 transition">
                  <td className="border px-2 py-1">{t.from_item}</td>
                  <td className="border px-2 py-1">{t.to_item}</td>
                  <td className="border px-2 py-1 text-blue-700 font-bold">{t.quantity}</td>
                  <td className="border px-2 py-1">{t.transformed_by}</td>
                  <td className="border px-2 py-1">{new Date(t.transformed_at).toLocaleString()}</td>
                  <td className="border px-2 py-1">{t.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ItemsTransformed;