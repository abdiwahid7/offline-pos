import ReceiptPaymentsList from "./ReceiptPaymentsList";
import React, { useEffect, useState } from "react";
import { DatabaseService } from "../../services/DatabaseService";

interface Supplier {
  id: number;
  name: string;
  contact_person?: string;
  phone?: string;
  balance: number;
}

interface Receipt {
  id: number;
  receipt_number: string;
  total_cost: number;
  totalPaid: number;
}

const MakePaymentToSupplier: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [supplierSearch, setSupplierSearch] = useState("");
  const [selectedSupplier, setSelectedSupplier] = useState<number | null>(null);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [allReceipts, setAllReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [reference, setReference] = useState<string>("");
  const [message, setMessage] = useState<string | null>(null);

  // Fetch suppliers with outstanding balances
  useEffect(() => {
    const fetchSuppliers = async () => {
      setLoading(true);
      try {
        const db = DatabaseService.getInstance();
        const result = await db.query(
          `SELECT s.id, s.name, s.contact_person, s.phone, COALESCE(SUM(gr.total),0) - COALESCE(SUM(sp.amount),0) - COALESCE(SUM(sr.amount),0) - COALESCE(SUM(gret.total_amount),0) as balance
           FROM suppliers s
           LEFT JOIN goods_receipts gr ON gr.supplier_id = s.id
           LEFT JOIN supplier_payments sp ON sp.supplier_id = s.id
           LEFT JOIN supplier_receipts sr ON sr.supplier_id = s.id
           LEFT JOIN goods_returns gret ON gret.supplier_id = s.id
           GROUP BY s.id`
        );
        setSuppliers(result || []);
      } catch {
        setSuppliers([]);
      }
      setLoading(false);
    };
    fetchSuppliers();
  }, []);

  // Fetch receipts for selected supplier
  useEffect(() => {
    if (!selectedSupplier) {
      setReceipts([]);
      setAllReceipts([]);
      return;
    }
    const fetchReceipts = async () => {
      setLoading(true);
      try {
        const db = DatabaseService.getInstance();
        const all = await db.query(
          `SELECT gr.id, gr.receipt_number, gr.total as total_cost,
                  (SELECT COALESCE(SUM(amount),0) FROM supplier_payments WHERE receipt_id = gr.id) as totalPaid
           FROM goods_receipts gr
           WHERE gr.supplier_id = ?
           ORDER BY gr.date ASC`,
          [selectedSupplier]
        );
        setAllReceipts(all || []);
        const unpaid = (all || []).filter(
          (r: Receipt) => r.total_cost > r.totalPaid
        );
        setReceipts(unpaid);
      } catch {
        setReceipts([]);
        setAllReceipts([]);
      }
      setLoading(false);
    };
    fetchReceipts();
  }, [selectedSupplier]);

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <h1 className="text-2xl font-bold mb-4">Make Payment To Supplier</h1>
      <div className="space-y-4 bg-white p-4 rounded shadow">
        <div>
          <label className="block mb-1 font-semibold">Supplier</label>
          <input
            className="border p-2 w-full mb-2"
            placeholder="Search supplier by name/contact..."
            value={supplierSearch}
            onChange={(e) => setSupplierSearch(e.target.value)}
          />
          <div className="max-h-40 overflow-y-auto border rounded">
            <ul>
              {suppliers
                .filter(
                  (s) =>
                    s.name
                      .toLowerCase()
                      .includes(supplierSearch.toLowerCase()) ||
                    (s.contact_person || "")
                      .toLowerCase()
                      .includes(supplierSearch.toLowerCase())
                )
                .map((s) => (
                  <li
                    key={s.id}
                    className={`p-2 cursor-pointer flex justify-between items-center ${
                      selectedSupplier === s.id
                        ? "bg-blue-100"
                        : "hover:bg-gray-100"
                    }`}
                    onClick={() => setSelectedSupplier(s.id)}
                  >
                    <span>
                      <span className="font-medium">{s.name}</span>
                      {s.contact_person && (
                        <span className="ml-2 text-xs text-gray-500">
                          ({s.contact_person})
                        </span>
                      )}
                    </span>
                    <span
                      className={`ml-2 px-2 py-1 rounded text-xs ${
                        s.balance > 0
                          ? "bg-red-100 text-red-700"
                          : "bg-green-100 text-green-700"
                      }`}
                    >
                      {s.balance > 0 ? `Owes KSH ${s.balance}` : "Settled"}
                    </span>
                  </li>
                ))}
              {suppliers.length === 0 && (
                <li className="p-2 text-gray-400">No suppliers found.</li>
              )}
            </ul>
          </div>
        </div>

        {selectedSupplier &&
          suppliers.find((s) => s.id === selectedSupplier) && (
            <>
              <div className="mb-4 p-4 bg-blue-50 rounded">
                <h2 className="text-lg font-semibold mb-2">
                  Supplier Dashboard
                </h2>
                <div className="flex flex-wrap gap-8 items-center">
                  <div>
                    <div className="text-gray-700">Supplier</div>
                    <div className="text-lg font-bold">
                      {suppliers.find((s) => s.id === selectedSupplier)?.name}
                    </div>
                    {suppliers.find((s) => s.id === selectedSupplier)
                      ?.contact_person && (
                      <div className="text-xs text-gray-500">
                        Contact:{" "}
                        {
                          suppliers.find((s) => s.id === selectedSupplier)
                            ?.contact_person
                        }
                      </div>
                    )}
                    {suppliers.find((s) => s.id === selectedSupplier)
                      ?.phone && (
                      <div className="text-xs text-gray-500">
                        Phone:{" "}
                        {
                          suppliers.find((s) => s.id === selectedSupplier)
                            ?.phone
                        }
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="text-gray-700">Outstanding Balance</div>
                    {(() => {
                      const supplier = suppliers.find(
                        (s) => s.id === selectedSupplier
                      );
                      if (!supplier)
                        return (
                          <div className="text-2xl font-bold text-gray-400">
                            N/A
                          </div>
                        );
                      const balance = supplier.balance ?? 0;
                      return (
                        <div
                          className={`text-2xl font-bold ${
                            balance > 0 ? "text-blue-800" : "text-green-700"
                          }`}
                        >
                          KSH {balance}
                        </div>
                      );
                    })()}
                  </div>
                  <div>
                    <div className="text-gray-700">Total Receipts</div>
                    <div className="text-2xl font-bold">
                      {allReceipts.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-700">Unpaid Receipts</div>
                    <div className="text-2xl font-bold text-red-600">
                      {receipts.length}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mb-4">
                <h3 className="font-semibold mb-2">Goods Received</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full border text-sm">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="px-2 py-1 border">Receipt #</th>
                        <th className="px-2 py-1 border">Total Cost</th>
                        <th className="px-2 py-1 border">Paid</th>
                        <th className="px-2 py-1 border">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allReceipts.length === 0 && (
                        <tr>
                          <td colSpan={4} className="text-center py-2">
                            No goods received.
                          </td>
                        </tr>
                      )}
                      {allReceipts.map((r) => (
                        <tr key={r.id}>
                          <td className="border px-2 py-1">
                            {r.receipt_number}
                          </td>
                          <td className="border px-2 py-1">
                            KSH {r.total_cost}
                          </td>
                          <td className="border px-2 py-1">
                            KSH {r.totalPaid}
                          </td>
                          <td className="border px-2 py-1">
                            {r.totalPaid >= r.total_cost ? (
                              <span className="text-green-700 font-semibold">
                                Paid
                              </span>
                            ) : r.totalPaid > 0 ? (
                              <span className="text-yellow-700 font-semibold">
                                Not Paid Fully
                                <br />
                                <span className="text-xs">
                                  Outstanding: KSH{" "}
                                  {(r.total_cost - r.totalPaid).toFixed(2)}
                                </span>
                              </span>
                            ) : (
                              <span className="text-red-700 font-semibold">
                                Unpaid
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {receipts.length > 0 ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setMessage(null);
                    setReference("");
                    if (!selectedReceipt || !amount) {
                      setMessage(
                        "Please select a receipt and enter an amount."
                      );
                      return;
                    }
                    if (!paymentMethod) {
                      setMessage("Please select a payment method.");
                      return;
                    }
                    setLoading(true);
                    try {
                      let result: unknown = null;
                      type ElectronAPI = {
                        invoke?: (
                          channel: string,
                          ...args: unknown[]
                        ) => Promise<unknown>;
                      };
                      const electronAPI = (
                        window as { electronAPI?: ElectronAPI }
                      ).electronAPI;
                      if (
                        electronAPI &&
                        typeof electronAPI.invoke === "function"
                      ) {
                        // Pass receipt_id here to link payment properly
                        result = await electronAPI.invoke(
                          "create-supplier-payment",
                          {
                            supplier_id: selectedSupplier,
                            amount: parseFloat(amount),
                            payment_date: new Date().toISOString(),
                            supplier_type: "",
                            payment_method: paymentMethod,
                            notes: notes,
                            receipt_id: selectedReceipt,
                          }
                        );
                        if (
                          result &&
                          typeof result === "object" &&
                          "reference" in result
                        ) {
                          setReference(
                            (result as { reference: string }).reference
                          );
                        } else {
                          setReference("");
                        }
                      } else {
                        // Fallback: Direct DB insert (for dev/testing)
                        const db = DatabaseService.getInstance();
                        await db.query(
                          `INSERT INTO supplier_payments (supplier_id, amount, payment_date, supplier_type, payment_method, notes, receipt_id) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                          [
                            selectedSupplier,
                            parseFloat(amount),
                            new Date().toISOString(),
                            "",
                            paymentMethod,
                            notes,
                            selectedReceipt,
                          ]
                        );
                        setReference("");
                      }
                      setMessage("Payment recorded successfully.");
                      setAmount("");
                      setPaymentMethod("");
                      setNotes("");
                      setSelectedReceipt(null);
                      // Refresh receipts and suppliers
                      const db = DatabaseService.getInstance();
                      const all = await db.query(
                        `SELECT gr.id, gr.receipt_number, gr.total as total_cost,
                              (SELECT COALESCE(SUM(amount),0) FROM supplier_payments WHERE receipt_id = gr.id) as totalPaid
                       FROM goods_receipts gr
                       WHERE gr.supplier_id = ?
                       ORDER BY gr.date ASC`,
                        [selectedSupplier]
                      );
                      setAllReceipts(all || []);
                      const unpaid = (all || []).filter(
                        (r: Receipt) => r.total_cost > r.totalPaid
                      );
                      setReceipts(unpaid);
                      // Also refresh suppliers
                      const supplierResult = await db.query(
                        `SELECT s.id, s.name, s.contact_person, s.phone, COALESCE(SUM(gr.total),0) - COALESCE(SUM(sp.amount),0) - COALESCE(SUM(sr.amount),0) - COALESCE(SUM(gret.total_amount),0) as balance
                       FROM suppliers s
                       LEFT JOIN goods_receipts gr ON gr.supplier_id = s.id
                       LEFT JOIN supplier_payments sp ON sp.supplier_id = s.id
                       LEFT JOIN supplier_receipts sr ON sr.supplier_id = s.id
                       LEFT JOIN goods_returns gret ON gret.supplier_id = s.id
                       GROUP BY s.id`
                      );
                      setSuppliers(supplierResult || []);
                    } catch {
                      setMessage("Error recording payment.");
                    }
                    setLoading(false);
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="block mb-1">Unpaid Receipts</label>
                    <select
                      className="border p-2 w-full"
                      value={selectedReceipt ?? ""}
                      onChange={(e) =>
                        setSelectedReceipt(
                          e.target.value ? Number(e.target.value) : null
                        )
                      }
                    >
                      <option value="">Select receipt...</option>
                      {receipts.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.receipt_number} | Amount: KSH {r.total_cost} |
                          Paid: KSH {r.totalPaid} | Balance: KSH{" "}
                          {(r.total_cost - r.totalPaid).toFixed(2)}
                        </option>
                      ))}
                    </select>
                  </div>
                  {selectedReceipt && (
                    <div className="mb-4">
                      <h4 className="font-semibold mb-2">
                        Payments for Receipt #
                        {
                          allReceipts.find((r) => r.id === selectedReceipt)
                            ?.receipt_number
                        }
                      </h4>
                      <ReceiptPaymentsList receiptId={selectedReceipt} />
                    </div>
                  )}
                  <div>
                    <label className="block mb-1">Amount</label>
                    <input
                      className="border p-2 w-full"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="Enter payment amount"
                    />
                  </div>
                  <div>
                    <label className="block mb-1">Payment Method</label>
                    <select
                      className="border p-2 w-full"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    >
                      <option value="">Select method...</option>
                      <option value="mobile money">Mobile Money</option>
                      <option value="bank transfer">Bank Transfer</option>
                      <option value="cash">Cash</option>
                      <option value="cheque">Cheque</option>
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1">Notes (optional)</label>
                    <input
                      className="border p-2 w-full"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Enter notes (optional)"
                    />
                  </div>
                  {reference && (
                    <div className="text-xs text-gray-500">
                      Reference: {reference}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="bg-blue-600 text-white px-4 py-2 rounded"
                    disabled={loading}
                  >
                    {loading ? "Processing..." : "Record Payment"}
                  </button>
                  {message && (
                    <div className="mt-2 text-sm text-center text-red-600">
                      {message}
                    </div>
                  )}
                </form>
              ) : (
                <div className="text-center text-gray-500 py-4">
                  All receipts for this supplier are fully paid.
                </div>
              )}
            </>
          )}
      </div>
    </div>
  );
};

export default MakePaymentToSupplier;
