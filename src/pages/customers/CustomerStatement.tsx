import React, { useState, useEffect } from "react";
import { Search, FileText } from "lucide-react";

interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
  balance: number;
}

interface StatementEntry {
  id: number;
  date: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
  type?: "sale" | "payment";
}

const CustomerStatement: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
    null
  );
  const [statementEntries, setStatementEntries] = useState<StatementEntry[]>(
    []
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  // Removed unused loading state

  useEffect(() => {
    const loadCustomers = async () => {
      try {
        if (window.electronAPI) {
          const result = await window.electronAPI.query(
            "SELECT id, name, email, phone, balance FROM customers ORDER BY name"
          );
          setCustomers(result || []);
        }
      } catch (error) {
        console.error("Error loading customers:", error);
      }
    };
    loadCustomers();
  }, []);

  useEffect(() => {
    if (selectedCustomer) {
      setStatementEntries([]);
      (async () => {
        let entries: StatementEntry[] = [];
        if (window.electronAPI) {
          // 1. Get Sales
          const sales = await window.electronAPI.query(
            `SELECT id, DATE(created_at) as date, 'Sale ' || invoice_number as description, total_amount as debit, 0 as credit, 0 as balance FROM sales WHERE customer_id = ?` +
              (dateFrom ? ` AND created_at >= ?` : "") +
              (dateTo ? ` AND created_at <= ?` : "") +
              ` ORDER BY created_at`,
            [
              selectedCustomer.id,
              ...(dateFrom ? [dateFrom] : []),
              ...(dateTo ? [dateTo] : []),
            ]
          );
          const salesEntries = (sales || []).map(
            (s: {
              id: number;
              date: string;
              description: string;
              debit: number;
            }) => ({
              id: s.id * 1000,
              date: s.date || "",
              description: s.description,
              debit: typeof s.debit === "number" ? s.debit : 0,
              credit: 0,
              balance: 0,
              type: "sale",
            })
          );

          // 2. Get Payments
          const payments = await window.electronAPI.query(
            `SELECT id, DATE(payment_date) as date, 'Payment ' || COALESCE(reference_number, id) as description, 0 as debit, amount as credit, 0 as balance FROM customer_payments WHERE customer_id = ?` +
              (dateFrom ? ` AND payment_date >= ?` : "") +
              (dateTo ? ` AND payment_date <= ?` : "") +
              ` ORDER BY payment_date`,
            [
              selectedCustomer.id,
              ...(dateFrom ? [dateFrom] : []),
              ...(dateTo ? [dateTo] : []),
            ]
          );
          const paymentEntries = (payments || []).map(
            (p: {
              id: number;
              date: string;
              description: string;
              credit: number;
            }) => ({
              id: p.id + 100000,
              date: p.date || "",
              description: p.description,
              debit: 0,
              credit: typeof p.credit === "number" ? p.credit : 0,
              balance: 0,
              type: "payment",
            })
          );

          // Combine and sort all entries by date
          entries = [...salesEntries, ...paymentEntries].sort(
            (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
          );

          // Calculate running balance
          let runningBalance = 0;
          for (const entry of entries) {
            runningBalance += (entry.debit || 0) - (entry.credit || 0);
            entry.balance = runningBalance;
          }
        }
        setStatementEntries(entries);
      })();
    }
  }, [selectedCustomer, dateFrom, dateTo]);

  const filteredCustomers = customers.filter(
    (customer) =>
      customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Customer Statement</h1>
        <p className="text-gray-600 mt-1">
          View and manage customer account statements
        </p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Customer Selection Panel */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 max-h-[70vh] min-h-0 flex flex-col">
          <div className="flex-1 min-h-0 overflow-y-auto p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Select Customer
            </h2>
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search customers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="max-h-96 overflow-y-auto">
              {filteredCustomers.map((customer) => (
                <div
                  key={customer.id}
                  onClick={() => setSelectedCustomer(customer)}
                  className={
                    "p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors" +
                    (selectedCustomer?.id === customer.id
                      ? " bg-blue-50 border-blue-200"
                      : "")
                  }
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900">
                        {customer.name}
                      </h3>
                      <p className="text-sm text-gray-600">{customer.email}</p>
                      <p className="text-sm text-gray-600">{customer.phone}</p>
                    </div>
                    <div className="text-right">
                      <span
                        className={
                          "text-sm font-medium" +
                          (customer.balance < 0
                            ? " text-red-600"
                            : customer.balance > 0
                            ? " text-green-600"
                            : " text-gray-600")
                        }
                      >
                        KSH{Math.abs(customer.balance).toFixed(2)}
                      </span>
                      <p className="text-xs text-gray-500">
                        {customer.balance < 0
                          ? "You Owe"
                          : customer.balance > 0
                          ? "They Owe"
                          : "Balanced"}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Statement Details Panel */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col max-h-[70vh]">
          <div className="p-6 border-b border-gray-200 flex-shrink-0">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-900">
                Statement Details
              </h2>
            </div>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto p-6">
            {selectedCustomer ? (
              <>
                <div className="max-h-[70vh] overflow-y-auto space-y-4">
                  <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg flex flex-col md:flex-row md:items-center md:justify-between gap-4 border border-blue-200">
                    <div>
                      <h3 className="font-bold text-xl text-blue-900 mb-1 flex items-center gap-2">
                        {selectedCustomer.name}
                        <span className="inline-block px-2 py-0.5 rounded text-xs font-semibold bg-blue-200 text-blue-800 ml-2">
                          Customer
                        </span>
                      </h3>
                      <div className="flex flex-col md:flex-row gap-2 text-sm text-blue-800">
                        <span>
                          Email: <b>{selectedCustomer.email}</b>
                        </span>
                        <span>
                          Phone: <b>{selectedCustomer.phone}</b>
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      {selectedCustomer.balance === 0 ? (
                        <span className="text-sm font-semibold text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
                          Settled
                        </span>
                      ) : selectedCustomer.balance > 0 ? (
                        <span className="text-sm font-semibold text-green-700 bg-green-100 px-3 py-1 rounded-full">
                          They Owe You{" "}
                          <b className="ml-1">
                            KSH{selectedCustomer.balance.toFixed(2)}
                          </b>
                        </span>
                      ) : (
                        <span className="text-sm font-semibold text-red-700 bg-red-100 px-3 py-1 rounded-full">
                          You Owe{" "}
                          <b className="ml-1">
                            KSH{Math.abs(selectedCustomer.balance).toFixed(2)}
                          </b>
                        </span>
                      )}
                      <span className="text-xs text-gray-500 mt-1">
                        Current Balance
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-4 mt-4">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      From Date
                    </label>
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      To Date
                    </label>
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">
                    Transaction History
                  </h3>
                  <div className="space-y-2">
                    {statementEntries.length === 0 ? (
                      <p className="text-gray-500">
                        No transactions found for the selected period.
                      </p>
                    ) : (
                      <>
                        {statementEntries.map((entry) => (
                          <div
                            key={entry.id}
                            className="flex items-center justify-between p-3 bg-white border border-gray-100 rounded-lg shadow-sm hover:shadow-md transition-shadow"
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                                  entry.type === "sale"
                                    ? "bg-blue-100 text-blue-700"
                                    : entry.type === "payment"
                                    ? "bg-green-100 text-green-700"
                                    : "bg-gray-100 text-gray-700"
                                }`}
                              >
                                {entry.type
                                  ? entry.type.charAt(0).toUpperCase() +
                                    entry.type.slice(1)
                                  : "-"}
                              </span>
                              <div>
                                <p className="font-medium text-gray-900">
                                  {entry.description || "-"}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {entry.date || "-"}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="flex gap-4 text-sm items-center">
                                {typeof entry.debit === "number" &&
                                  entry.debit > 0 && (
                                    <span className="text-blue-600 font-semibold">
                                      -KSH{entry.debit.toFixed(2)}
                                    </span>
                                  )}
                                {typeof entry.credit === "number" &&
                                  entry.credit > 0 && (
                                    <span className="text-green-600 font-semibold">
                                      +KSH{entry.credit.toFixed(2)}
                                    </span>
                                  )}
                              </div>
                              <p className="text-xs text-gray-500">
                                Balance: KSH
                                {typeof entry.balance === "number"
                                  ? entry.balance.toFixed(2)
                                  : "0.00"}
                              </p>
                            </div>
                          </div>
                        ))}
                        {/* Summary Row */}
                        <div className="flex justify-end mt-2">
                          <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2 text-sm font-semibold text-blue-900">
                            Ending Balance: KSH
                            {statementEntries.length > 0
                              ? statementEntries[
                                  statementEntries.length - 1
                                ].balance.toFixed(2)
                              : "0.00"}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">
                  Select a customer to view their statement
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerStatement;
