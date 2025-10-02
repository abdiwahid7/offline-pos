import React, { useEffect, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { Scale, BarChart3, TrendingUp, TrendingDown } from "lucide-react";
import { DatabaseService } from "../../services/DatabaseService";

interface BalanceSheetData {
  cash: number;
  inventory: number;
  receivables: number;
  payables: number;
  equity: number;
}

const BalanceSheet: React.FC = () => {
  const { user } = useAuth();
  if (!user || (user.role !== "admin" && user.role !== "manager")) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-20">
        <Scale className="w-16 h-16 text-gray-400 mb-4" />
        <h2 className="text-2xl font-semibold text-gray-700 mb-2">
          Access Denied
        </h2>
        <p className="text-gray-500">
          You do not have permission to view this page.
        </p>
      </div>
    );
  }
  const [data, setData] = useState<BalanceSheetData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const db = DatabaseService.getInstance();
        // Cash on hand (from sales paid in cash)
        const cashRes = await db.query(
          `SELECT COALESCE(SUM(paid_amount), 0) as amount FROM sales WHERE payment_method = 'cash'`
        );
        // Inventory value (at selling price)
        const invRes = await db.query(
          `SELECT COALESCE(SUM(selling_price * stock_quantity), 0) as value FROM products`
        );
        // Receivables (customer debts: credit sales not fully paid)
        const recRes = await db.query(
          `SELECT COALESCE(SUM(total_amount - paid_amount), 0) as receivable FROM sales WHERE status != 'paid' OR payment_method = 'credit'`
        );
        // Payables (supplier debts: negative balances)
        const payRes = await db.query(
          `SELECT COALESCE(SUM(ABS(balance)), 0) as payable FROM suppliers WHERE balance < 0`
        );

        const cash = cashRes[0]?.amount || 0;
        const inventory = invRes[0]?.value || 0;
        const receivables = recRes[0]?.receivable || 0;
        const payables = payRes[0]?.payable || 0;
        const equity = cash + inventory + receivables - payables;

        setData({ cash, inventory, receivables, payables, equity });
      } catch {
        setData(null);
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Balance Sheet</h1>
        <p className="text-gray-600">Financial position statement</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow-sm border flex items-center gap-3">
          <span className="h-8 w-8 text-green-600 font-bold text-lg flex items-center justify-center">
            KSH
          </span>
          <div>
            <p className="text-sm font-medium text-gray-500">Cash on Hand</p>
            <p className="text-xl font-bold text-gray-900">
              {data ? `KSH ${data.cash.toLocaleString()}` : "-"}
            </p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border flex items-center gap-3">
          <BarChart3 className="h-8 w-8 text-blue-600" />
          <div>
            <p className="text-sm font-medium text-gray-500">Inventory Value</p>
            <p className="text-xl font-bold text-gray-900">
              {data ? `KSH ${data.inventory.toLocaleString()}` : "-"}
            </p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border flex items-center gap-3">
          <TrendingUp className="h-8 w-8 text-indigo-600" />
          <div>
            <p className="text-sm font-medium text-gray-500">Receivables</p>
            <p className="text-xl font-bold text-gray-900">
              {data ? `KSH ${data.receivables.toLocaleString()}` : "-"}
            </p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border flex items-center gap-3">
          <TrendingDown className="h-8 w-8 text-red-600" />
          <div>
            <p className="text-sm font-medium text-gray-500">Payables</p>
            <p className="text-xl font-bold text-gray-900">
              {data ? `KSH ${data.payables.toLocaleString()}` : "-"}
            </p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border flex items-center gap-3">
          <Scale className="h-8 w-8 text-purple-600" />
          <div>
            <p className="text-sm font-medium text-gray-500">Equity</p>
            <p className="text-xl font-bold text-gray-900">
              {data ? `KSH ${data.equity.toLocaleString()}` : "-"}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        {loading ? (
          <div className="text-center py-12 text-gray-400">
            Loading balance sheet...
          </div>
        ) : !data ? (
          <div className="text-center py-12 text-gray-400">
            No balance sheet data found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs md:text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-2 text-left">Category</th>
                  <th className="px-4 py-2 text-right">Amount (KSH)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="px-4 py-2">Cash on Hand</td>
                  <td className="px-4 py-2 text-right">
                    {`KSH ${data.cash.toLocaleString()}`}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2">Inventory Value</td>
                  <td className="px-4 py-2 text-right">
                    {`KSH ${data.inventory.toLocaleString()}`}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2">Receivables</td>
                  <td className="px-4 py-2 text-right">
                    {`KSH ${data.receivables.toLocaleString()}`}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2">Payables</td>
                  <td className="px-4 py-2 text-right text-red-600">
                    -{`KSH ${data.payables.toLocaleString()}`}
                  </td>
                </tr>
                <tr className="font-bold border-t">
                  <td className="px-4 py-2">Equity</td>
                  <td className="px-4 py-2 text-right">
                    {`KSH ${data.equity.toLocaleString()}`}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default BalanceSheet;
