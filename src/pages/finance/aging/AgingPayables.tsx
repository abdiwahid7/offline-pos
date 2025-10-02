import React, { useEffect, useState } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import { DatabaseService } from "../../../services/DatabaseService";

interface AgingRow {
  supplier: string;
  current: number;
  days30: number;
  days60: number;
  days90: number;
  days90plus: number;
  total: number;
}

const AgingPayables: React.FC = () => {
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
        // Get all suppliers with negative balances (amount owed)
        const suppliers = await db.query(`
          SELECT s.id, s.name as supplier, s.balance,
            (SELECT MAX(p.created_at) FROM purchases p WHERE p.supplier_id = s.id) as last_purchase_date
          FROM suppliers s
          WHERE s.balance < 0
        `);
        // Group by supplier and bucket by age
        const now = new Date();
        const buckets: { [supplier: string]: AgingRow } = {};
        suppliers.forEach(
          (sup: {
            supplier: string;
            balance: number;
            last_purchase_date: string;
          }) => {
            const due = Math.abs(Number(sup.balance));
            if (due <= 0) return;
            const supplier = sup.supplier || "Unknown";
            const purchaseDate = sup.last_purchase_date
              ? new Date(sup.last_purchase_date)
              : null;
            const days =
              purchaseDate && !isNaN(purchaseDate.getTime())
                ? Math.floor(
                    (now.getTime() - purchaseDate.getTime()) /
                      (1000 * 60 * 60 * 24)
                  )
                : 0;
            if (!buckets[supplier]) {
              buckets[supplier] = {
                supplier,
                current: 0,
                days30: 0,
                days60: 0,
                days90: 0,
                days90plus: 0,
                total: 0,
              };
            }
            if (days <= 30) buckets[supplier].current += due;
            else if (days <= 60) buckets[supplier].days30 += due;
            else if (days <= 90) buckets[supplier].days60 += due;
            else if (days <= 120) buckets[supplier].days90 += due;
            else buckets[supplier].days90plus += due;
            buckets[supplier].total += due;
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
          Aging Payables
        </h1>
        <p className="text-gray-600">Accounts payable aging analysis</p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        {loading ? (
          <div className="text-center py-12 text-gray-400">
            Loading aging payables...
          </div>
        ) : rows.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            No outstanding payables found.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
            <table className="min-w-full text-xs md:text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-2 text-left">Supplier</th>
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
                  <tr key={row.supplier} className="hover:bg-gray-50">
                    <td className="px-4 py-2 whitespace-nowrap">
                      {row.supplier}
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

export default AgingPayables;
