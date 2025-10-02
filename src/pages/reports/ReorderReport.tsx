import React, { useState, useEffect } from 'react';
import { AlertTriangle, Search } from 'lucide-react';

type ReorderItem = {
  id: number;
  name: string;
  sku: string;
  stock_quantity: number;
  min_stock_level: number;
  supplier: string;
};

const ReorderReport: React.FC = () => {
  const [items, setItems] = useState<ReorderItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [summary, setSummary] = useState({ total_items: 0 });

  const loadItems = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(
          `SELECT p.id, p.name, p.barcode as sku, p.stock_quantity, p.min_stock_level, s.name as supplier
           FROM products p
           LEFT JOIN suppliers s ON p.supplier_id = s.id
           WHERE p.stock_quantity <= p.min_stock_level
           ORDER BY p.stock_quantity ASC`
        );
        setItems(result || []);
        setSummary({ total_items: (result || []).length });
      }
    } catch {
      setItems([]);
      setSummary({ total_items: 0 });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadItems();
  }, []);

  const filteredItems = items.filter(i =>
    search === '' ||
    (i.name && i.name.toLowerCase().includes(search.toLowerCase())) ||
    (i.sku && i.sku.toLowerCase().includes(search.toLowerCase())) ||
    (i.supplier && i.supplier.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Items Re-order Report</h1>
          <p className="text-gray-600">View items that need to be reordered</p>
        </div>
        <div className="flex items-center gap-2">
          <AlertTriangle className="text-yellow-600" size={24} />
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex flex-wrap gap-8 items-center justify-between mb-4">
          <div>
            <div className="text-gray-500 text-xs uppercase">Total Items</div>
            <div className="text-2xl font-bold">{summary.total_items}</div>
          </div>
        </div>
        <div className="flex items-center mb-4">
          <div className="relative w-full md:w-1/3">
            <input
              type="text"
              placeholder="Search by name, SKU, supplier..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg w-full focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <Search className="absolute left-2 top-2.5 text-gray-400" size={18} />
          </div>
        </div>
        <div className="overflow-x-auto max-h-[60vh] scrollbar-thin scrollbar-thumb-yellow-200 scrollbar-track-yellow-50">
          <table className="min-w-full text-sm border">
            <thead className="sticky top-0 bg-gray-50 z-10">
              <tr>
                <th className="px-2 py-2 border">Name</th>
                <th className="px-2 py-2 border">SKU</th>
                <th className="px-2 py-2 border">Current Stock</th>
                <th className="px-2 py-2 border">Reorder Level</th>
                <th className="px-2 py-2 border">Supplier</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-8">Loading...</td></tr>
              ) : filteredItems.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-8 text-gray-400">No items need to be reordered.</td></tr>
              ) : filteredItems.map(item => (
                <tr key={item.id} className="hover:bg-yellow-50 transition">
                  <td className="border px-2 py-1">{item.name}</td>
                  <td className="border px-2 py-1 font-mono">{item.sku}</td>
                  <td className="border px-2 py-1 text-yellow-700 font-bold">{item.stock_quantity}</td>
                  <td className="border px-2 py-1">{item.min_stock_level}</td>
                  <td className="border px-2 py-1">{item.supplier || <span className="text-gray-400">Unknown</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ReorderReport;