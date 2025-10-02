import React, { useState, useEffect } from "react";
import {
  DollarSign,
  Save,
  ArrowLeft,
  User,
  Calendar,
  FileText,
} from "lucide-react";
import { Link } from "react-router-dom";
import SupplierSelect from "../../components/SupplierSelect";

interface Supplier {
  id: number;
  name: string;
  contact_person: string;
  balance: number;
}

interface PaymentMethod {
  id: string;
  name: string;
  icon: React.ReactNode;
}

const ReceiveCashFromSupplier: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState("");
  const [receiptData, setReceiptData] = useState({
    amount: "",
    payment_method: "cash",
    reference_number: "",
    receipt_date: new Date().toISOString().split("T")[0],
    notes: "",
  });
  const [isLoading, setIsLoading] = useState(false);

  const paymentMethods: PaymentMethod[] = [
    { id: "cash", name: "Cash", icon: <DollarSign size={16} /> },
    { id: "check", name: "Check", icon: <FileText size={16} /> },
    {
      id: "bank_transfer",
      name: "Bank Transfer",
      icon: <FileText size={16} />,
    },
  ];

  useEffect(() => {
    loadSuppliers();
    generateReferenceNumber();
  }, []);

  const loadSuppliers = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(
          "SELECT * FROM suppliers ORDER BY name"
        );
        setSuppliers(result || []);
      } else {
        // Mock data for development
        setSuppliers([
          {
            id: 1,
            name: "Tech Solutions Ltd",
            contact_person: "John Smith",
            balance: 500.0,
          },
          {
            id: 2,
            name: "Fresh Foods Co",
            contact_person: "Mary Johnson",
            balance: -850.5,
          },
          {
            id: 3,
            name: "Office Supplies Inc",
            contact_person: "David Brown",
            balance: 200.75,
          },
        ]);
      }
    } catch (error) {
      console.error("Error loading suppliers:", error);
    }
  };

  const generateReferenceNumber = () => {
    const now = new Date();
    const ref = `REC${now.getFullYear()}${(now.getMonth() + 1)
      .toString()
      .padStart(2, "0")}${now.getDate().toString().padStart(2, "0")}${now
      .getHours()
      .toString()
      .padStart(2, "0")}${now.getMinutes().toString().padStart(2, "0")}`;
    setReceiptData((prev) => ({ ...prev, reference_number: ref }));
  };

  const getSelectedSupplierData = () => {
    return suppliers.find((s) => s.id.toString() === selectedSupplier);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier || !receiptData.amount) {
      alert("Please select a supplier and enter receipt amount");
      return;
    }

    const amount = parseFloat(receiptData.amount);

    setIsLoading(true);
    try {
      if (window.electronAPI) {
        // Record cash receipt
        await window.electronAPI.query(
          `
          INSERT INTO supplier_receipts (supplier_id, amount, payment_method, reference_number, receipt_date, notes)
          VALUES (?, ?, ?, ?, ?, ?)
        `,
          [
            selectedSupplier,
            amount,
            receiptData.payment_method,
            receiptData.reference_number,
            receiptData.receipt_date,
            receiptData.notes,
          ]
        );

        // Update supplier balance (subtract received amount)
        await window.electronAPI.query(
          `
          UPDATE suppliers SET balance = balance - ? WHERE id = ?
        `,
          [amount, selectedSupplier]
        );

        alert("Cash receipt recorded successfully!");

        // Reset form
        setReceiptData({
          amount: "",
          payment_method: "cash",
          reference_number: "",
          receipt_date: new Date().toISOString().split("T")[0],
          notes: "",
        });
        setSelectedSupplier("");
        generateReferenceNumber();
        loadSuppliers();
      }
    } catch (error) {
      console.error("Error recording receipt:", error);
      alert("Failed to record cash receipt");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6">
        <div className="flex items-center mb-4">
          <Link
            to="/"
            className="mr-4 p-2 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Receive Cash From Supplier
            </h1>
            <p className="text-gray-600 mt-1">
              Record cash receipts and refunds from suppliers
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Receipt Form */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center mb-6">
              <div className="bg-green-100 p-3 rounded-full">
                <DollarSign className="text-green-600" size={24} />
              </div>
              <div className="ml-4">
                <h2 className="text-xl font-semibold text-gray-900">
                  Cash Receipt Details
                </h2>
                <p className="text-gray-600">Enter cash receipt information</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Supplier *
                </label>
                <SupplierSelect
                  value={selectedSupplier}
                  onChange={setSelectedSupplier}
                  placeholder="Select Supplier"
                  required
                  showBalance
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Receipt Amount *
                  </label>
                  <div className="relative">
                    <DollarSign
                      className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                      size={16}
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={receiptData.amount}
                      onChange={(e) =>
                        setReceiptData({
                          ...receiptData,
                          amount: e.target.value,
                        })
                      }
                      className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="0.00"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Receipt Date *
                  </label>
                  <div className="relative">
                    <Calendar
                      className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                      size={16}
                    />
                    <input
                      type="date"
                      value={receiptData.receipt_date}
                      onChange={(e) =>
                        setReceiptData({
                          ...receiptData,
                          receipt_date: e.target.value,
                        })
                      }
                      className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Method *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {paymentMethods.map((method) => (
                    <label
                      key={method.id}
                      className="flex items-center p-3 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50"
                    >
                      <input
                        type="radio"
                        value={method.id}
                        checked={receiptData.payment_method === method.id}
                        onChange={(e) =>
                          setReceiptData({
                            ...receiptData,
                            payment_method: e.target.value,
                          })
                        }
                        className="mr-2"
                      />
                      {method.icon}
                      <span className="ml-2 text-sm">{method.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Reference Number
                </label>
                <input
                  type="text"
                  value={receiptData.reference_number}
                  onChange={(e) =>
                    setReceiptData({
                      ...receiptData,
                      reference_number: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Receipt reference or check number"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <textarea
                  value={receiptData.notes}
                  onChange={(e) =>
                    setReceiptData({ ...receiptData, notes: e.target.value })
                  }
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Additional notes about this receipt"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || !selectedSupplier || !receiptData.amount}
                className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
              >
                {isLoading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                ) : (
                  <>
                    <Save size={20} className="mr-2" />
                    Record Receipt
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Supplier Information */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center mb-4">
              <User className="text-blue-600 mr-2" size={24} />
              <h2 className="text-xl font-semibold text-gray-900">
                Supplier Information
              </h2>
            </div>

            {selectedSupplier ? (
              <div className="space-y-4">
                {(() => {
                  const supplier = getSelectedSupplierData();
                  if (!supplier) return null;

                  return (
                    <>
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <h3 className="font-semibold text-blue-900">
                          {supplier.name}
                        </h3>
                        <p className="text-blue-700">
                          Contact: {supplier.contact_person}
                        </p>
                      </div>

                      <div
                        className={`p-4 rounded-lg ${
                          supplier.balance >= 0 ? "bg-green-50" : "bg-red-50"
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <span
                            className={`font-medium ${
                              supplier.balance >= 0
                                ? "text-green-800"
                                : "text-red-800"
                            }`}
                          >
                            Current Balance:
                          </span>
                          <span
                            className={`font-bold text-xl ${
                              supplier.balance >= 0
                                ? "text-green-900"
                                : "text-red-900"
                            }`}
                          >
                            KSH {Math.abs(supplier.balance).toFixed(2)}
                            {supplier.balance >= 0 ? " (Credit)" : " (Owed)"}
                          </span>
                        </div>
                        <p
                          className={`text-sm mt-1 ${
                            supplier.balance >= 0
                              ? "text-green-700"
                              : "text-red-700"
                          }`}
                        >
                          {supplier.balance >= 0
                            ? "Supplier has credit balance"
                            : "Amount owed to supplier"}
                        </p>
                      </div>

                      {receiptData.amount && (
                        <div className="bg-gray-50 p-4 rounded-lg">
                          <h4 className="font-medium text-gray-800 mb-2">
                            Receipt Preview
                          </h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span>Current Balance:</span>
                              <span
                                className={
                                  supplier.balance >= 0
                                    ? "text-green-600"
                                    : "text-red-600"
                                }
                              >
                                KSH {Math.abs(supplier.balance).toFixed(2)}{" "}
                                {supplier.balance >= 0 ? "(Credit)" : "(Owed)"}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>Receipt Amount:</span>
                              <span className="text-green-600">
                                KSH
                                {parseFloat(receiptData.amount || "0").toFixed(
                                  2
                                )}
                              </span>
                            </div>
                            <div className="flex justify-between font-semibold border-t pt-2">
                              <span>New Balance:</span>
                              <span
                                className={`${
                                  supplier.balance -
                                    parseFloat(receiptData.amount || "0") >=
                                  0
                                    ? "text-green-600"
                                    : "text-red-600"
                                }`}
                              >
                                KSH
                                {Math.abs(
                                  supplier.balance -
                                    parseFloat(receiptData.amount || "0")
                                ).toFixed(2)}
                                {supplier.balance -
                                  parseFloat(receiptData.amount || "0") >=
                                0
                                  ? " (Credit)"
                                  : " (Owed)"}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            ) : (
              <div className="text-center py-12">
                <User className="mx-auto text-gray-400 mb-4" size={48} />
                <p className="text-gray-500">
                  Select a supplier to view receipt details
                </p>
                <p className="text-sm text-gray-400">
                  Record cash received from suppliers for refunds or credits
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Suppliers Overview */}
        <div className="mt-6 bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Supplier Balances Overview
          </h3>

          {suppliers.length === 0 ? (
            <div className="text-center py-8">
              <User className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-500">No suppliers found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {suppliers.map((supplier) => (
                <div
                  key={supplier.id}
                  onClick={() => setSelectedSupplier(supplier.id.toString())}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    selectedSupplier === supplier.id.toString()
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-medium text-gray-900">
                        {supplier.name}
                      </h4>
                      <p className="text-sm text-gray-600">
                        {supplier.contact_person}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p
                      className={`font-bold ${
                        supplier.balance >= 0
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      ${Math.abs(supplier.balance).toFixed(2)}
                    </p>
                    <p className="text-sm text-gray-500">
                      {supplier.balance >= 0 ? "Credit Balance" : "Amount Owed"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Summary Cards */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="bg-green-100 p-3 rounded-full">
                <DollarSign className="text-green-600" size={24} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">
                  Total Credits
                </p>
                <p className="text-2xl font-bold text-gray-900">
                  $
                  {suppliers
                    .filter((s) => s.balance > 0)
                    .reduce((sum, s) => sum + s.balance, 0)
                    .toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="bg-red-100 p-3 rounded-full">
                <DollarSign className="text-red-600" size={24} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Owed</p>
                <p className="text-2xl font-bold text-gray-900">
                  $
                  {suppliers
                    .filter((s) => s.balance < 0)
                    .reduce((sum, s) => sum + Math.abs(s.balance), 0)
                    .toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="bg-blue-100 p-3 rounded-full">
                <User className="text-blue-600" size={24} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Net Balance</p>
                <p className="text-2xl font-bold text-gray-900">
                  ${suppliers.reduce((sum, s) => sum + s.balance, 0).toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReceiveCashFromSupplier;
