import React, { useState, useEffect } from "react";
import {
  Settings,
  Save,
  ArrowLeft,
  User,
  Calendar,
  FileText,
  Plus,
  Minus,
  DollarSign,
} from "lucide-react";
import { Link } from "react-router-dom";

interface Supplier {
  id: number;
  name: string;
  contact_person: string;
  balance: number;
}

interface StatementEntry {
  id: number;
  date: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
  type: "purchase" | "payment" | "adjustment" | "return";
}

const ModifySupplierStatement: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState("");
  const [statementEntries, setStatementEntries] = useState<StatementEntry[]>(
    []
  );
  const [adjustmentData, setAdjustmentData] = useState({
    amount: "",
    type: "debit",
    description: "",
    date: new Date().toISOString().split("T")[0],
    notes: "",
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadSuppliers();
  }, []);

  useEffect(() => {
    if (selectedSupplier) {
      loadStatementEntries();
    }
  }, [selectedSupplier]);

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
            balance: -1250.0,
          },
          {
            id: 2,
            name: "Fresh Foods Co",
            contact_person: "Mary Johnson",
            balance: 500.0,
          },
          {
            id: 3,
            name: "Office Supplies Inc",
            contact_person: "David Brown",
            balance: -320.75,
          },
        ]);
      }
    } catch (error) {
      console.error("Error loading suppliers:", error);
    }
  };

  const loadStatementEntries = async () => {
    try {
      if (window.electronAPI) {
        // Load statement entries for selected supplier
        const result = await window.electronAPI.query(
          `
          SELECT * FROM supplier_statement_entries 
          WHERE supplier_id = ? 
          ORDER BY date DESC, id DESC
        `,
          [selectedSupplier]
        );
        setStatementEntries(result || []);
      } else {
        // Mock data for development
        const mockEntries: StatementEntry[] = [
          {
            id: 1,
            date: "2024-01-20",
            description: "Purchase Order #PO-001",
            debit: 1500.0,
            credit: 0,
            balance: -1500.0,
            type: "purchase",
          },
          {
            id: 2,
            date: "2024-01-18",
            description: "Payment Received",
            debit: 0,
            credit: 250.0,
            balance: -1250.0,
            type: "payment",
          },
          {
            id: 3,
            date: "2024-01-15",
            description: "Balance Adjustment",
            debit: 0,
            credit: 100.0,
            balance: -1000.0,
            type: "adjustment",
          },
        ];
        setStatementEntries(mockEntries);
      }
    } catch (error) {
      console.error("Error loading statement entries:", error);
    }
  };

  const getSelectedSupplierData = () => {
    return suppliers.find((s) => s.id.toString() === selectedSupplier);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !selectedSupplier ||
      !adjustmentData.amount ||
      !adjustmentData.description
    ) {
      alert("Please fill in all required fields");
      return;
    }

    const amount = parseFloat(adjustmentData.amount);
    const supplier = getSelectedSupplierData();

    if (!supplier) return;

    setIsLoading(true);
    try {
      if (window.electronAPI) {
        // Record statement adjustment
        const debit = adjustmentData.type === "debit" ? amount : 0;
        const credit = adjustmentData.type === "credit" ? amount : 0;
        const balanceChange =
          adjustmentData.type === "debit" ? -amount : amount;

        await window.electronAPI.query(
          `
          INSERT INTO supplier_statement_entries (supplier_id, date, description, debit, credit, type, notes)
          VALUES (?, ?, ?, ?, ?, 'adjustment', ?)
        `,
          [
            selectedSupplier,
            adjustmentData.date,
            adjustmentData.description,
            debit,
            credit,
            adjustmentData.notes,
          ]
        );

        // Update supplier balance
        await window.electronAPI.query(
          `
          UPDATE suppliers SET balance = balance + ? WHERE id = ?
        `,
          [balanceChange, selectedSupplier]
        );

        alert("Statement adjustment recorded successfully!");

        // Reset form
        setAdjustmentData({
          amount: "",
          type: "debit",
          description: "",
          date: new Date().toISOString().split("T")[0],
          notes: "",
        });

        loadSuppliers();
        loadStatementEntries();
      }
    } catch (error) {
      console.error("Error recording adjustment:", error);
      alert("Failed to record statement adjustment");
    } finally {
      setIsLoading(false);
    }
  };

  const getEntryTypeColor = (type: string) => {
    switch (type) {
      case "purchase":
        return "bg-red-100 text-red-800";
      case "payment":
        return "bg-green-100 text-green-800";
      case "adjustment":
        return "bg-blue-100 text-blue-800";
      case "return":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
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
              Modify Supplier Statement
            </h1>
            <p className="text-gray-600 mt-1">
              Make adjustments to supplier account statements
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Adjustment Form */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center mb-6">
              <div className="bg-blue-100 p-3 rounded-full">
                <Settings className="text-blue-600" size={24} />
              </div>
              <div className="ml-4">
                <h2 className="text-xl font-semibold text-gray-900">
                  Statement Adjustment
                </h2>
                <p className="text-gray-600">
                  Make corrections to supplier accounts
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Supplier *
                </label>
                <select
                  value={selectedSupplier}
                  onChange={(e) => setSelectedSupplier(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Select Supplier</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name} (Balance: ${supplier.balance.toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Adjustment Amount *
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
                      value={adjustmentData.amount}
                      onChange={(e) =>
                        setAdjustmentData({
                          ...adjustmentData,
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
                    Adjustment Date *
                  </label>
                  <div className="relative">
                    <Calendar
                      className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                      size={16}
                    />
                    <input
                      type="date"
                      value={adjustmentData.date}
                      onChange={(e) =>
                        setAdjustmentData({
                          ...adjustmentData,
                          date: e.target.value,
                        })
                      }
                      className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Adjustment Type *
                </label>
                <div className="flex space-x-4">
                  <label className="flex items-center p-3 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="radio"
                      value="debit"
                      checked={adjustmentData.type === "debit"}
                      onChange={(e) =>
                        setAdjustmentData({
                          ...adjustmentData,
                          type: e.target.value,
                        })
                      }
                      className="mr-2"
                    />
                    <Minus className="text-red-600 mr-1" size={16} />
                    <span className="text-sm">
                      Debit (Increase Amount Owed)
                    </span>
                  </label>
                  <label className="flex items-center p-3 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="radio"
                      value="credit"
                      checked={adjustmentData.type === "credit"}
                      onChange={(e) =>
                        setAdjustmentData({
                          ...adjustmentData,
                          type: e.target.value,
                        })
                      }
                      className="mr-2"
                    />
                    <Plus className="text-green-600 mr-1" size={16} />
                    <span className="text-sm">
                      Credit (Decrease Amount Owed)
                    </span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description *
                </label>
                <input
                  type="text"
                  value={adjustmentData.description}
                  onChange={(e) =>
                    setAdjustmentData({
                      ...adjustmentData,
                      description: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter adjustment description"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <textarea
                  value={adjustmentData.notes}
                  onChange={(e) =>
                    setAdjustmentData({
                      ...adjustmentData,
                      notes: e.target.value,
                    })
                  }
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Additional notes about this adjustment"
                />
              </div>

              {/* Adjustment Preview */}
              {selectedSupplier && adjustmentData.amount && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">
                    Adjustment Preview
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Current Balance:</span>
                      <span
                        className={
                          getSelectedSupplierData()?.balance! >= 0
                            ? "text-green-600"
                            : "text-red-600"
                        }
                      >
                        $
                        {Math.abs(
                          getSelectedSupplierData()?.balance || 0
                        ).toFixed(2)}
                        {getSelectedSupplierData()?.balance! >= 0
                          ? " (Credit)"
                          : " (Owed)"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Adjustment:</span>
                      <span
                        className={
                          adjustmentData.type === "debit"
                            ? "text-red-600"
                            : "text-green-600"
                        }
                      >
                        {adjustmentData.type === "debit" ? "-" : "+"}$
                        {parseFloat(adjustmentData.amount || "0").toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between font-semibold border-t pt-2">
                      <span>New Balance:</span>
                      <span>
                        {(() => {
                          const currentBalance =
                            getSelectedSupplierData()?.balance || 0;
                          const adjustmentAmount = parseFloat(
                            adjustmentData.amount || "0"
                          );
                          const newBalance =
                            adjustmentData.type === "debit"
                              ? currentBalance - adjustmentAmount
                              : currentBalance + adjustmentAmount;

                          return (
                            <span
                              className={
                                newBalance >= 0
                                  ? "text-green-600"
                                  : "text-red-600"
                              }
                            >
                              ${Math.abs(newBalance).toFixed(2)}
                              {newBalance >= 0 ? " (Credit)" : " (Owed)"}
                            </span>
                          );
                        })()}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  isLoading ||
                  !selectedSupplier ||
                  !adjustmentData.amount ||
                  !adjustmentData.description
                }
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
              >
                {isLoading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                ) : (
                  <>
                    <Save size={20} className="mr-2" />
                    Record Adjustment
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Statement History */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center mb-4">
              <FileText className="text-green-600 mr-2" size={24} />
              <h2 className="text-xl font-semibold text-gray-900">
                Statement History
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
                        <div className="mt-2">
                          <span className="text-blue-800 font-medium">
                            Current Balance:{" "}
                          </span>
                          <span
                            className={`font-bold ${
                              supplier.balance >= 0
                                ? "text-green-600"
                                : "text-red-600"
                            }`}
                          >
                            KSH {Math.abs(supplier.balance).toFixed(2)}
                            {supplier.balance >= 0 ? " (Credit)" : " (Owed)"}
                          </span>
                        </div>
                      </div>

                      <div className="max-h-96 overflow-y-auto">
                        {statementEntries.length === 0 ? (
                          <div className="text-center py-8">
                            <FileText
                              className="mx-auto text-gray-400 mb-4"
                              size={48}
                            />
                            <p className="text-gray-500">
                              No statement entries found
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {statementEntries.map((entry) => (
                              <div
                                key={entry.id}
                                className="border border-gray-200 rounded-lg p-3"
                              >
                                <div className="flex justify-between items-start mb-2">
                                  <div>
                                    <p className="font-medium text-gray-900">
                                      {entry.description}
                                    </p>
                                    <p className="text-sm text-gray-600">
                                      {new Date(
                                        entry.date
                                      ).toLocaleDateString()}
                                    </p>
                                  </div>
                                  <span
                                    className={`px-2 py-1 rounded-full text-xs font-medium ${getEntryTypeColor(
                                      entry.type
                                    )}`}
                                  >
                                    {entry.type}
                                  </span>
                                </div>

                                <div className="grid grid-cols-3 gap-4 text-sm">
                                  <div>
                                    <span className="text-gray-600">
                                      Debit:
                                    </span>
                                    <p className="font-medium text-red-600">
                                      {entry.debit > 0
                                        ? `KSH ${entry.debit.toFixed(2)}`
                                        : "-"}
                                    </p>
                                  </div>
                                  <div>
                                    <span className="text-gray-600">
                                      Credit:
                                    </span>
                                    <p className="font-medium text-green-600">
                                      {entry.credit > 0
                                        ? `KSH ${entry.credit.toFixed(2)}`
                                        : "-"}
                                    </p>
                                  </div>
                                  <div>
                                    <span className="text-gray-600">
                                      Balance:
                                    </span>
                                    <p
                                      className={`font-medium ${
                                        entry.balance >= 0
                                          ? "text-green-600"
                                          : "text-red-600"
                                      }`}
                                    >
                                      KSH {Math.abs(entry.balance).toFixed(2)}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>
            ) : (
              <div className="text-center py-12">
                <User className="mx-auto text-gray-400 mb-4" size={48} />
                <p className="text-gray-500">
                  Select a supplier to view statement history
                </p>
                <p className="text-sm text-gray-400">
                  Statement entries and adjustments will appear here
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-6 bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Statement Adjustment Guidelines
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-gray-600">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">
                When to Use Adjustments:
              </h4>
              <ul className="space-y-1">
                <li>• Correct data entry errors</li>
                <li>• Apply discounts or penalties</li>
                <li>• Record write-offs or bad debt</li>
                <li>• Adjust for currency fluctuations</li>
                <li>• Record promotional credits</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">
                Adjustment Types:
              </h4>
              <ul className="space-y-1">
                <li>
                  • <strong>Debit:</strong> Increases amount owed to supplier
                </li>
                <li>
                  • <strong>Credit:</strong> Decreases amount owed to supplier
                </li>
                <li>• Always provide clear descriptions</li>
                <li>• Include supporting documentation references</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModifySupplierStatement;
