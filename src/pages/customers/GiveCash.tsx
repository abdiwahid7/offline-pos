import React, { useState, useEffect } from 'react';
import { Save } from 'lucide-react';

interface Customer {
  id: number;
  name: string;
  balance: number;
}

const GiveCash: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [selectedCustomerBalance, setSelectedCustomerBalance] = useState<number | null>(null);

  // Remove unused imports to fix eslint errors
  const [cashData, setCashData] = useState({
    amount: '',
    reason: '',
    notes: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(`
          SELECT * FROM customers ORDER BY name
        `);
        setCustomers(result || []);
      }
    } catch (error) {
      console.error('Error loading customers:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !cashData.amount) return;

    const amount = parseFloat(cashData.amount);
    if (selectedCustomerBalance !== null && amount > selectedCustomerBalance) {
      alert('Amount cannot exceed available credit.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (window.electronAPI) {
        // Record cash payment
        await window.electronAPI.query(`
          INSERT INTO customer_cash_payments (customer_id, amount, reason, notes, payment_date)
          VALUES (?, ?, ?, ?, ?)
        `, [selectedCustomer, amount, cashData.reason, cashData.notes, new Date().toISOString()]);

        // Update customer balance
        await window.electronAPI.query(`
          UPDATE customers SET balance = balance - ? WHERE id = ?
        `, [amount, selectedCustomer]);

        alert('Cash payment recorded successfully!');
        setCashData({ amount: '', reason: '', notes: '' });
        setSelectedCustomer('');
        setSelectedCustomerBalance(null);
        loadCustomers();
        window.location.reload();
      }
    } catch (error) {
      console.error('Error recording cash payment:', error);
      alert('Failed to record cash payment');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Give Cash to Customer</h1>
        <p className="text-gray-600">Record cash payments made to customers</p>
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
                const customer = customers.find(c => String(c.id) === customerId);
                setSelectedCustomerBalance(customer ? customer.balance : null);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">Select Customer</option>
              {customers.map(customer => (
                <option key={customer.id} value={customer.id}>
                  {customer.name} (Credit: ${typeof customer.balance === 'number' ? customer.balance.toFixed(2) : '0.00'})
                </option>
              ))}
            </select>
          </div>

          {selectedCustomerBalance !== null && (
            <div className="mb-4 text-center">
              <div className="text-2xl font-bold text-red-600">
                ${typeof selectedCustomerBalance === 'number' ? selectedCustomerBalance.toFixed(2) : '0.00'}
              </div>
              <div className="text-sm text-gray-600">
                Outstanding Balance
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Amount *
              </label>
              <input
                type="number"
                step="0.01"
                value={cashData.amount}
                onChange={(e) => setCashData({...cashData, amount: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Reason
              </label>
              <input
                type="text"
                value={cashData.reason}
                onChange={(e) => setCashData({...cashData, reason: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="e.g., Refund, Bonus"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes
            </label>
            <textarea
              value={cashData.notes}
              onChange={(e) => setCashData({...cashData, notes: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              placeholder="Additional notes about the cash payment..."
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                Processing...
              </>
            ) : (
              <>
                <Save size={20} className="mr-2" />
                Record Cash Payment
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default GiveCash;