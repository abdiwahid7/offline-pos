import React, { useState, useEffect } from "react";
import { Receipt, Search } from "lucide-react";

type ReceiptSummary = {
  receipt_number: string;
  sale_date: string;
  customer_name: string | null;
  total_sale: number;
  total_return: number;
  net_sale: number;
};

const SalesReturnsReceipt: React.FC = () => {
  const [receipts, setReceipts] = useState<ReceiptSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [summary, setSummary] = useState({
    total_receipts: 0,
    total_sale: 0,
    total_return: 0,
    net_sale: 0,
  });

  const loadReceipts = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(
          `SELECT s.receipt_number, DATE(s.created_at) as sale_date, c.name as customer_name,
                  COALESCE(SUM(s.total_amount),0) as total_sale,
                  COALESCE((SELECT SUM(r.total_amount) FROM sales_returns r WHERE r.sale_id = s.id),0) as total_return,
                  COALESCE(SUM(s.total_amount),0) - COALESCE((SELECT SUM(r.total_amount) FROM sales_returns r WHERE r.sale_id = s.id),0) as net_sale
           FROM sales s
           LEFT JOIN customers c ON s.customer_id = c.id
           GROUP BY s.receipt_number, sale_date, customer_name
           ORDER BY sale_date DESC`
        );
        setReceipts(result || []);
        // Calculate summary
        let total_sale = 0,
          total_return = 0,
          net_sale = 0;
        (result || []).forEach((row: ReceiptSummary) => {
          total_sale += Number(row.total_sale);
          total_return += Number(row.total_return);
          net_sale += Number(row.net_sale);
        });
        setSummary({
          total_receipts: (result || []).length,
          total_sale,
          total_return,
          net_sale,
        });
      }
    } catch {
      setReceipts([]);
      setSummary({
        total_receipts: 0,
        total_sale: 0,
        total_return: 0,
        net_sale: 0,
      });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadReceipts();
  }, []);

  const filteredReceipts = receipts.filter(
    (r) =>
      search === "" ||
      (r.receipt_number &&
        r.receipt_number.toLowerCase().includes(search.toLowerCase())) ||
      (r.customer_name &&
        r.customer_name.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Summary of Sales and Returns by Receipt
          </h1>
          <p className="text-gray-600">
            Receipt-based sales and returns summary
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Receipt className="text-blue-600" size={24} />
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex flex-wrap gap-8 items-center justify-between mb-4">
          <div>
            <div className="text-gray-500 text-xs uppercase">Receipts</div>
            <div className="text-2xl font-bold">{summary.total_receipts}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Total Sales</div>
            <div className="text-2xl font-bold text-blue-700">{`KSH${summary.total_sale}`}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Total Returns</div>
            <div className="text-2xl font-bold text-red-700">{`KSH${summary.total_return}`}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs uppercase">Net Sales</div>
            <div className="text-2xl font-bold text-green-700">{`KSH${summary.net_sale}`}</div>
          </div>
        </div>
        <div className="flex items-center mb-4">
          <div className="relative w-full md:w-1/3">
            <input
              type="text"
              placeholder="Search by receipt, customer..."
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
                <th className="px-2 py-2 border">Receipt #</th>
                <th className="px-2 py-2 border">Date</th>
                <th className="px-2 py-2 border">Customer</th>
                <th className="px-2 py-2 border">Total Sale</th>
                <th className="px-2 py-2 border">Total Return</th>
                <th className="px-2 py-2 border">Net Sale</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-8">
                    Loading...
                  </td>
                </tr>
              ) : filteredReceipts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-gray-400">
                    No sales/returns found.
                  </td>
                </tr>
              ) : (
                filteredReceipts.map((r, idx) => (
                  <tr
                    key={
                      r.receipt_number ||
                      `${r.sale_date}-${r.customer_name || ""}-${idx}`
                    }
                    className="hover:bg-blue-50 transition"
                  >
                    <td className="border px-2 py-1 font-mono">
                      {r.receipt_number}
                    </td>
                    <td className="border px-2 py-1">{r.sale_date}</td>
                    <td className="border px-2 py-1">
                      {r.customer_name || (
                        <span className="text-gray-400">Walk-in</span>
                      )}
                    </td>
                    <td className="border px-2 py-1 text-blue-700 font-bold">{`KSH${r.total_sale}`}</td>
                    <td className="border px-2 py-1 text-red-700 font-bold">{`KSH${r.total_return}`}</td>
                    <td className="border px-2 py-1 text-green-700 font-bold">{`KSH${r.net_sale}`}</td>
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

export default SalesReturnsReceipt;
