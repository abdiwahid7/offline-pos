import React, { useEffect, useState } from "react";
import { DatabaseService } from "../../services/DatabaseService";

interface Payment {
  id: number;
  amount: number;
  payment_date: string;
  payment_method: string;
  reference: string;
  notes: string;
}

const ReceiptPaymentsList: React.FC<{ receiptId: number }> = ({ receiptId }) => {
  const [payments, setPayments] = useState<Payment[]>([]);
  useEffect(() => {
    const fetchPayments = async () => {
      const db = DatabaseService.getInstance();
      const result = await db.query(
        `SELECT id, amount, payment_date, payment_method, reference, notes FROM supplier_payments WHERE receipt_id = ? ORDER BY payment_date ASC`,
        [receiptId]
      );
      setPayments(result || []);
    };
    fetchPayments();
  }, [receiptId]);
  if (payments.length === 0) return <div className="text-xs text-gray-400">No payments yet.</div>;
  return (
    <table className="min-w-full border text-xs">
      <thead>
        <tr className="bg-gray-50">
          <th className="px-2 py-1 border">Date</th>
          <th className="px-2 py-1 border">Amount</th>
          <th className="px-2 py-1 border">Method</th>
          <th className="px-2 py-1 border">Reference</th>
          <th className="px-2 py-1 border">Notes</th>
        </tr>
      </thead>
      <tbody>
        {payments.map((p) => (
          <tr key={p.id}>
            <td className="border px-2 py-1">{new Date(p.payment_date).toLocaleString()}</td>
            <td className="border px-2 py-1">${p.amount}</td>
            <td className="border px-2 py-1">{p.payment_method}</td>
            <td className="border px-2 py-1">{p.reference}</td>
            <td className="border px-2 py-1">{p.notes}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default ReceiptPaymentsList;