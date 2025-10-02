import React, { useState, useEffect, useMemo } from 'react';
import { DollarSign, User, TrendingUp, TrendingDown } from 'lucide-react';

interface CustomerBalance {
  id: number;
  name: string;
  phone: string;
  email: string;
  balance: number;
  lastTransaction: string;
  totalPurchases: number;
}

const CustomersBalances: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerBalance[]>([]);
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    loadCustomerBalances();
  }, []);

  const loadCustomerBalances = async () => {
    try {
      if (window.electronAPI) {
        // Use the new IPC handler for customers with outstanding balances
        const result: any[] = await window.electronAPI.invoke('customers-with-balance-list');

        if (result.length === 0) {
          setCustomers([]);
          setLoading(false);
          return;
        }

        const customerIds = result.map((customer: any) => customer.id).join(',');

        // Batch queries for last transaction and total purchases
        const lastTransactionRows = await window.electronAPI.query(
          `SELECT customer_id, MAX(created_at) as last_transaction FROM sales WHERE customer_id IN (${customerIds}) GROUP BY customer_id`
        );

        const totalPurchasesRows = await window.electronAPI.query(
          `SELECT customer_id, COALESCE(SUM(total_amount), 0) as total_purchases FROM sales WHERE customer_id IN (${customerIds}) GROUP BY customer_id`
        );

        const lastTransactionMap: Record<number, string> = {};
        lastTransactionRows.forEach((row: any) => {
          lastTransactionMap[row.customer_id] = row.last_transaction;
        });

        const totalPurchasesMap: Record<number, number> = {};
        totalPurchasesRows.forEach((row: any) => {
          totalPurchasesMap[row.customer_id] = row.total_purchases;
        });

        const customersData = result.map((customer: any) => ({
          id: customer.id,
          name: customer.name,
          phone: customer.phone || '',
          email: customer.email || '',
          balance: customer.balance,
          lastTransaction: lastTransactionMap[customer.id] || customer.created_at,
          totalPurchases: totalPurchasesMap[customer.id] || 0
        }));

        setCustomers(customersData);
      }
    } catch (error) {
      console.error('Error loading customer balances:', error);
    } finally {
      setLoading(false);
    }
  };

  const customersWithBalances = customers;
  const totalOwed = customers.filter(c => c.balance < 0).reduce((sum, c) => sum + Math.abs(c.balance), 0);
  const totalCredit = customers.filter(c => c.balance > 0).reduce((sum, c) => sum + c.balance, 0);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Customers With Balances</h1>
        <p className="text-gray-600">View customers with outstanding balances</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-blue-100 p-3 rounded-full">
              <User className="text-blue-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Customers with Balances</p>
              <p className="text-2xl font-bold text-gray-900">{customersWithBalances.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-red-100 p-3 rounded-full">
              <TrendingDown className="text-red-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Owed</p>
              <p className="text-2xl font-bold text-gray-900">${totalOwed.toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-green-100 p-3 rounded-full">
              <TrendingUp className="text-green-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Credit</p>
              <p className="text-2xl font-bold text-gray-900">${totalCredit.toFixed(2)}</p>
            </div>
          </div>
        </div>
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
                  Balance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Last Transaction
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Purchases
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {customersWithBalances.map((customer) => (
                <tr key={customer.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{customer.name}</div>
                    <div className="text-sm text-gray-500">{customer.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`text-sm font-medium ${
                      customer.balance > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      ${Math.abs(customer.balance).toFixed(2)}
                      {customer.balance > 0 ? ' (Credit)' : ' (Owes)'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {customer.lastTransaction ? new Date(customer.lastTransaction).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${customer.totalPurchases.toFixed(2)}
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

export default CustomersBalances;