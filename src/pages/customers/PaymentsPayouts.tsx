import React, { useState, useEffect } from "react";
// ...existing code...

interface PaymentPayout {
  id: number;
  customerId: number;
  customerName: string;
  type: "payment" | "payout";
  amount: number;
  method: string;
  date: string;
  reference: string;
  notes: string;
}

const PaymentsPayouts: React.FC = () => {
  const [transactions, setTransactions] = useState<PaymentPayout[]>([]);
  // ...existing code...

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    try {
      if (window.electronAPI) {
        const payments = await window.electronAPI.query(`
          SELECT cp.*, c.name as customer_name, 'payment' as type
          FROM customer_payments cp
          JOIN customers c ON cp.customer_id = c.id
          ORDER BY cp.payment_date DESC
        `);

        const payouts = await window.electronAPI.query(`
          SELECT ccp.*, c.name as customer_name, 'payout' as type
          FROM customer_cash_payments ccp
          JOIN customers c ON ccp.customer_id = c.id
          ORDER BY ccp.payment_date DESC
        `);

        type TransactionRaw = {
          id: number;
          customer_id: number;
          customer_name: string;
          type: "payment" | "payout";
          amount: number;
          payment_method?: string;
          payment_date: string;
          reference_number?: string;
          notes?: string;
        };
        const combined = [...(payments || []), ...(payouts || [])].map(
          (transaction: TransactionRaw) => ({
            id: transaction.id,
            customerId: transaction.customer_id,
            customerName: transaction.customer_name,
            type: transaction.type,
            amount: transaction.amount,
            method: transaction.payment_method || "cash",
            date: transaction.payment_date.split("T")[0],
            reference:
              transaction.reference_number ||
              `${transaction.type.toUpperCase()}-${transaction.id}`,
            notes: transaction.notes || "",
          })
        );

        setTransactions(combined);
      }
    } catch (error) {
      console.error("Error loading transactions:", error);
    } finally {
      // ...existing code...
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          List of Received Payments and Payouts
        </h1>
        <p className="text-gray-600">View all customer payment transactions</p>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Method
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {transactions.map((transaction) => (
                <tr key={transaction.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {transaction.customerName}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        transaction.type === "payment"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {transaction.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {`KSH${transaction.amount.toFixed(2)}`}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {transaction.method}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(transaction.date).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default PaymentsPayouts;
