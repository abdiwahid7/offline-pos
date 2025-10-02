import React, { useState, useEffect } from 'react';
import { Settings, User, DollarSign, Save } from 'lucide-react';

interface Customer {
  id: number;
  name: string;
  balance: number;
}

const AdjustStatement: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [adjustmentData, setAdjustmentData] = useState({
    amount: '',
    type: 'debit',
    description: '',
    notes: ''
  });
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query('SELECT * FROM customers ORDER BY name');
        setCustomers(result || []);
      }
    } catch (error) {
      console.error('Error loading customers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !adjustmentData.amount) return;
    
    setIsSubmitting(true);
    try {
      if (window.electronAPI) {
        const amount = parseFloat(adjustmentData.amount);
        const balanceChange = adjustmentData.type === 'debit' ? -amount : amount;
        
        // Record adjustment
        await window.electronAPI.query(`
          INSERT INTO customer_adjustments (customer_id, amount, type, description, notes, adjustment_date)
          VALUES (?, ?, ?, ?, ?, ?)
        `, [selectedCustomer, amount, adjustmentData.type, adjustmentData.description, adjustmentData.notes, new Date().toISOString()]);
        
        // Update customer balance
        await window.electronAPI.query(`
          UPDATE customers SET balance = balance + ? WHERE id = ?
        `, [balanceChange, selectedCustomer]);
        
        alert('Statement adjustment recorded successfully!');
        setAdjustmentData({ amount: '', type: 'debit', description: '', notes: '' });
        setSelectedCustomer('');
        loadCustomers();
      }
    } catch (error) {
      console.error('Error recording adjustment:', error);
      alert('Failed to record adjustment');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Adjust Customer Statement</h1>
        <p className="text-gray-600">Make adjustments to customer account statements</p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Customer *
            </label>
            <select
              value={selectedCustomer}
              onChange={(e) => setSelectedCustomer(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">Select Customer</option>
              {customers.map(customer => (
                <option key={customer.id} value={customer.id}>
                  {customer.name} (Balance: ${typeof customer.balance === 'number' && !isNaN(customer.balance) ? customer.balance.toFixed(2) : '0.00'})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Adjustment Amount *
              </label>
              <input
                type="number"
                step="0.01"
                value={adjustmentData.amount}
                onChange={(e) => setAdjustmentData({...adjustmentData, amount: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Adjustment Type *
              </label>
              <select
                value={adjustmentData.type}
                onChange={(e) => setAdjustmentData({...adjustmentData, type: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="debit">Debit (Increase Balance)</option>
                <option value="credit">Credit (Decrease Balance)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center"
          >
            <Save size={20} className="mr-2" />
            Record Adjustment
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdjustStatement;