import React, { useEffect, useState } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import { DatabaseService } from "../../../services/DatabaseService";

interface AgingRow {
  customer: string;
  current: number;
  days30: number;
  days60: number;
  days90: number;
  days90plus: number;
  total: number;
}

const AgingReceivables: React.FC = () => {
  const { user } = useAuth();
  if (!user || (user.role !== "admin" && user.role !== "manager")) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-20">
        <span className="w-16 h-16 text-gray-400 mb-4">⏳</span>
        <h2 className="text-2xl font-semibold text-gray-700 mb-2">
          Access Denied
        </h2>
        <p className="text-gray-500">
          You do not have permission to view this page.
        </p>
      </div>
    );
  }
  const [rows, setRows] = useState<AgingRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const db = DatabaseService.getInstance();
        // Get all unpaid/partially paid credit sales with customer info
        const sales = await db.query(`
          SELECT s.id, s.customer_id, c.name as customer, s.created_at as date, s.total_amount, s.paid_amount
          FROM sales s
          LEFT JOIN customers c ON s.customer_id = c.id
          WHERE (s.status != 'paid' OR s.payment_method = 'credit') AND s.total_amount > s.paid_amount
        `);
        // Group by customer and bucket by age
        const now = new Date();
        const buckets: { [customer: string]: AgingRow } = {};
        sales.forEach(
          (sale: {
            total_amount: number;
            paid_amount: number;
            customer: string;
            date: string;
          }) => {
            const due = Number(sale.total_amount) - Number(sale.paid_amount);
            if (due <= 0) return;
            const customer = sale.customer || "Unknown";
            const saleDate = new Date(sale.date);
            const days = Math.floor(
              (now.getTime() - saleDate.getTime()) / (1000 * 60 * 60 * 24)
            );
            if (!buckets[customer]) {
              buckets[customer] = {
                customer,
                current: 0,
                days30: 0,
                days60: 0,
                days90: 0,
                days90plus: 0,
                total: 0,
              };
            }
            if (days <= 30) buckets[customer].current += due;
            else if (days <= 60) buckets[customer].days30 += due;
            else if (days <= 90) buckets[customer].days60 += due;
            else if (days <= 120) buckets[customer].days90 += due;
            else buckets[customer].days90plus += due;
            buckets[customer].total += due;
          }
        );
        setRows(Object.values(buckets));
      } catch {
        setRows([]);
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Aging Receivables
        </h1>
        <p className="text-gray-600">Accounts receivable aging analysis</p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        {loading ? (
          <div className="text-center py-12 text-gray-400">
            Loading aging receivables...
          </div>
        ) : rows.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            No outstanding receivables found.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
            <table className="min-w-full text-xs md:text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-2 text-left">Customer</th>
                  <th className="px-4 py-2 text-right">0-30d</th>
                  <th className="px-4 py-2 text-right">31-60d</th>
                  <th className="px-4 py-2 text-right">61-90d</th>
                  <th className="px-4 py-2 text-right">91-120d</th>
                  <th className="px-4 py-2 text-right">120+d</th>
                  <th className="px-4 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.customer} className="hover:bg-gray-50">
                    <td className="px-4 py-2 whitespace-nowrap">
                      {row.customer}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-right">
                      {row.current ? row.current.toLocaleString() : ""}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-right">
                      {row.days30 ? row.days30.toLocaleString() : ""}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-right">
                      {row.days60 ? row.days60.toLocaleString() : ""}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-right">
                      {row.days90 ? row.days90.toLocaleString() : ""}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-right">
                      {row.days90plus ? row.days90plus.toLocaleString() : ""}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-right font-semibold">
                      {row.total.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AgingReceivables;
