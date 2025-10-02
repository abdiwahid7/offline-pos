import React, { useState, useEffect } from "react";
import { Save } from "lucide-react";

interface Customer {
  id: number;
  name: string;
  balance: number;
  phone: string;
  email: string;
}

// ...existing code...

const ReceivePayment: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [selectedCustomerBalance, setSelectedCustomerBalance] = useState<
    number | null
  >(null);
  const [paymentData, setPaymentData] = useState({
    amount: "",
    payment_method: "cash",
    reference_number: "",
    payment_date: new Date().toISOString().split("T")[0],
    notes: "",
  });
  // ...existing code...

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(`
          SELECT c.*,
                 COALESCE(SUM(CASE WHEN s.payment_method = 'credit' AND s.paid_amount < s.total_amount THEN s.total_amount - s.paid_amount ELSE 0 END), 0) as outstanding
          FROM customers c
          LEFT JOIN sales s ON c.id = s.customer_id
          GROUP BY c.id
          ORDER BY c.name
        `);
        const customersWithOutstanding = (result || []).map(
          (customer: Customer & { outstanding: number }) => ({
            ...customer,
            balance: -customer.outstanding, // Negative for owes
          })
        );
        setCustomers(customersWithOutstanding);
      }
    } catch (error) {
      console.error("Error loading customers:", error);
    } finally {
      // ...existing code...
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !paymentData.amount) return;

    // ...existing code...
    try {
      if (window.electronAPI) {
        const amount = parseFloat(paymentData.amount);

        // Record payment
        await window.electronAPI.query(
          `
          INSERT INTO customer_payments (customer_id, amount, payment_date, notes)
          VALUES (?, ?, ?, ?)
        `,
          [
            selectedCustomer,
            amount,
            paymentData.payment_date,
            paymentData.notes,
          ]
        );

        // Apply payment to outstanding credit sales
        let remainingAmount = amount;
        const creditSales = await window.electronAPI.query(
          `
          SELECT id, total_amount, paid_amount FROM sales
          WHERE customer_id = ? AND payment_method = 'credit' AND paid_amount < total_amount
          ORDER BY created_at ASC
        `,
          [selectedCustomer]
        );

        for (const sale of creditSales) {
          if (remainingAmount <= 0) break;
          const outstanding = sale.total_amount - sale.paid_amount;
          const applyAmount = Math.min(remainingAmount, outstanding);
          const newPaidAmount = sale.paid_amount + applyAmount;
          await window.electronAPI.query(
            `
            UPDATE sales SET paid_amount = ?, status = CASE WHEN ? >= total_amount THEN 'paid' ELSE 'partial' END WHERE id = ?
          `,
            [newPaidAmount, newPaidAmount, sale.id]
          );
          remainingAmount -= applyAmount;
        }

        alert("Payment recorded successfully!");
        setPaymentData({
          amount: "",
          payment_method: "cash",
          reference_number: "",
          payment_date: new Date().toISOString().split("T")[0],
          notes: "",
        });
        setSelectedCustomer("");
        loadCustomers();
        window.location.reload();
      }
    } catch (error) {
      console.error("Error recording payment:", error);
      alert("Failed to record payment");
    } finally {
      // ...existing code...
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Receive Payment from Customer
        </h1>
        <p className="text-gray-600">Record payments received from customers</p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Customer *
            </label>
            <select
              value={selectedCustomer}
              onChange={(e) => {
                const customerId = e.target.value;
                setSelectedCustomer(customerId);
                const customer = customers.find(
                  (c) => String(c.id) === customerId
                );
                setSelectedCustomerBalance(customer ? customer.balance : null);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">Select Customer</option>
              {customers.map((customer) => {
                const balance = customer.balance || 0;
                let balanceText = "";
                if (balance > 0) {
                  balanceText = `Credit: KSH${balance.toFixed(2)}`;
                } else if (balance < 0) {
                  balanceText = `Owes: KSH${Math.abs(balance).toFixed(2)}`;
                } else {
                  balanceText = "Balanced";
                }
                return (
                  <option key={customer.id} value={customer.id}>
                    {customer.name} ({balanceText})
                  </option>
                );
              })}
            </select>
          </div>

          {selectedCustomerBalance !== null && (
            <div className="mb-4 flex flex-col items-center justify-center">
              <div
                className={`text-3xl font-extrabold px-6 py-2 rounded-lg shadow-lg bg-blue-50 ${
                  selectedCustomerBalance < 0
                    ? "text-blue-800"
                    : "text-green-700"
                }`}
                style={{ minWidth: "220px" }}
              >
                {`KSH${Math.abs(selectedCustomerBalance).toFixed(2)}`}
              </div>
              <div className="text-base font-semibold text-gray-700 mt-1">
                Outstanding Balance
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Payment Amount *
              </label>
              <input
                type="number"
                step="0.01"
                value={paymentData.amount}
                onChange={(e) =>
                  setPaymentData({ ...paymentData, amount: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Payment Method *
              </label>
              <select
                value={paymentData.payment_method}
                onChange={(e) =>
                  setPaymentData({
                    ...paymentData,
                    payment_method: e.target.value,
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="cash">Cash</option>
                <option value="check">Check</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="credit_card">Credit Card</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Reference Number
              </label>
              <input
                type="text"
                value={paymentData.reference_number}
                onChange={(e) =>
                  setPaymentData({
                    ...paymentData,
                    reference_number: e.target.value,
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Check number, transaction ID, etc."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Payment Date *
              </label>
              <input
                type="date"
                value={paymentData.payment_date}
                onChange={(e) =>
                  setPaymentData({
                    ...paymentData,
                    payment_date: e.target.value,
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes
            </label>
            <textarea
              value={paymentData.notes}
              onChange={(e) =>
                setPaymentData({ ...paymentData, notes: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              placeholder="Additional notes about the payment..."
            />
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center"
          >
            <Save size={20} className="mr-2" />
            Record Payment
          </button>
        </form>
      </div>
    </div>
  );
};

export default ReceivePayment;
