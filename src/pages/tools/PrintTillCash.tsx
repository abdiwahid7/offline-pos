import React, { useEffect, useState } from "react";

// Print-specific CSS for clean printout
const printStyles = `
@media print {
  body * { visibility: hidden !important; }
  #cash-print-report, #cash-print-report * { visibility: visible !important; }
  #cash-print-report { position: absolute; left: 0; top: 0; width: 100vw; background: white; box-shadow: none; }
  button, input, form, .no-print { display: none !important; }
}
`;
import { Printer, RefreshCw } from "lucide-react";
import { DatabaseService } from "../../services/DatabaseService";

interface Sale {
  id: number;
  customer_id: number;
  total_amount: number;
  paid_amount: number;
  created_at: string;
  type: string; // 'sale' or 'return'
}

const PrintTillCash: React.FC = () => {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async (periodStart?: string, periodEnd?: string) => {
    setLoading(true);
    setError(null);
    try {
      const db = DatabaseService.getInstance();
      let salesQuery =
        "SELECT id, customer_id, total_amount, created_at, 'sale' as type FROM sales WHERE payment_method = 'cash'";
      let returnsQuery =
        "SELECT sr.id, sr.customer_id, sr.total_amount, sr.created_at, 'return' as type FROM sales_returns sr JOIN sales s ON sr.sale_id = s.id WHERE s.payment_method = 'cash'";
      const params: any[] = [];
      if (periodStart && periodEnd) {
        salesQuery += " AND DATE(created_at) BETWEEN ? AND ?";
        returnsQuery += " AND DATE(sr.created_at) BETWEEN ? AND ?";
        params.push(periodStart, periodEnd);
      }
      const cashSales = await db.query(salesQuery, params);
      let cashReturns: Sale[] = [];
      try {
        cashReturns = await db.query(returnsQuery, params);
      } catch {
        // If no sales_returns table, fallback to negative cash sales
        cashReturns = (cashSales as Sale[])
          .filter((s) => s.total_amount < 0)
          .map((s) => ({ ...s, type: "return" }));
      }
      const all = [...cashSales, ...cashReturns].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      setSales(all);
    } catch (e: any) {
      setError("Failed to load cash sales/returns.");
    } finally {
      setLoading(false);
    }
  };

  const handlePeriodSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (startDate && endDate) {
      fetchData(startDate, endDate);
    }
  };

  const totalSales = sales
    .filter((s) => s.type === "sale")
    .reduce((sum, s) => sum + Math.abs(s.total_amount), 0);
  const totalReturns = sales
    .filter((s) => s.type === "return")
    .reduce((sum, s) => sum + Math.abs(s.total_amount), 0);

  return (
    <>
      <style>{printStyles}</style>
      <div id="cash-print-report" className="p-6 max-w-7xl mx-auto">
        <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Print Till Cash Sales & Cash Returns
            </h1>
            <p className="text-gray-600">Print cash register summary</p>
          </div>
          <form
            onSubmit={handlePeriodSearch}
            className="flex flex-col md:flex-row items-center gap-2 no-print"
          >
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border rounded px-2 py-1"
              required
            />
            <span className="mx-1">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border rounded px-2 py-1"
              required
            />
            <button
              type="submit"
              className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => {
                setStartDate("");
                setEndDate("");
                fetchData();
              }}
              className="bg-gray-100 text-gray-700 px-3 py-1 rounded hover:bg-gray-200"
            >
              Reset
            </button>
          </form>
          <button
            onClick={() => fetchData(startDate, endDate)}
            className="flex items-center gap-2 bg-gray-100 px-3 py-2 rounded hover:bg-gray-200 text-gray-700 no-print"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="mb-6 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-blue-50 rounded p-4 text-center">
              <div className="text-gray-500 text-xs">Total Cash Sales</div>
              <div className="text-xl font-bold text-blue-700">
                {`KSH ${totalSales.toLocaleString()}`}
              </div>
            </div>
            <div className="bg-red-50 rounded p-4 text-center">
              <div className="text-gray-500 text-xs">Total Cash Returns</div>
              <div className="text-xl font-bold text-red-700">
                {`KSH ${totalReturns.toLocaleString()}`}
              </div>
            </div>
          </div>

          {error && <div className="text-red-600 mb-4">{error}</div>}
          {loading ? (
            <div className="text-center py-12 text-gray-400">Loading...</div>
          ) : (
            <div className="overflow-x-auto max-h-[400px] overflow-y-auto rounded shadow bg-white text-xs md:text-sm">
              <table className="min-w-full divide-y divide-gray-200 text-xs md:text-sm">
                <thead className="bg-gray-50 sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-2 text-left">Type</th>
                    <th className="px-4 py-2 text-left">Amount</th>
                    <th className="px-4 py-2 text-left">Date</th>
                    <th className="px-4 py-2 text-left">Customer ID</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {sales.map((s) => (
                    <tr
                      key={s.id + s.type}
                      className={s.type === "return" ? "bg-red-50" : ""}
                    >
                      <td className="px-4 py-2 font-medium">
                        {s.type === "sale" ? "Sale" : "Return"}
                      </td>
                      <td className="px-4 py-2">
                        {`KSH ${Math.abs(s.total_amount).toLocaleString()}`}
                      </td>
                      <td className="px-4 py-2">
                        {new Date(s.created_at).toLocaleString()}
                      </td>
                      <td className="px-4 py-2">{s.customer_id}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="text-center mt-8 no-print">
            <button
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
              onClick={() => window.print()}
            >
              <Printer className="w-5 h-5" /> Print Report
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default PrintTillCash;
