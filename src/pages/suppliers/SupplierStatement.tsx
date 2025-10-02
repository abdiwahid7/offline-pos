import React, { useState, useEffect } from "react";
import { Search, FileText } from "lucide-react";
import jsPDF from "jspdf";

interface Supplier {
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
  type: "purchase" | "payment" | "adjustment" | "return";
}

const SupplierStatement: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(
    null
  );
  const [statementEntries, setStatementEntries] = useState<StatementEntry[]>(
    []
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadSuppliers = async () => {
      try {
        if (window.electronAPI) {
          const result = await window.electronAPI.query(
            "SELECT id, name, email, phone, 0 as balance FROM suppliers ORDER BY name"
          );
          setSuppliers(result || []);
        }
      } catch (error) {
        console.error("Error loading suppliers:", error);
      }
    };
    loadSuppliers();
  }, []);

  useEffect(() => {
    if (selectedSupplier) {
      setStatementEntries([]);
      (async () => {
        let entries: StatementEntry[] = [];
        if (window.electronAPI) {
          // 1. Get Goods Receipts (Purchases)
          const grs = await window.electronAPI.invoke("goods-receipts-list");
          const supplierGRs = (grs || [])
            .filter((gr: any) => gr.supplier_id === selectedSupplier.id)
            .filter((gr: any) => {
              if (dateFrom && gr.receipt_date < dateFrom) return false;
              if (dateTo && gr.receipt_date > dateTo) return false;
              // Only include if total_cost is a positive number
              if (typeof gr.total !== "number" || gr.total <= 0) return false;
              return true;
            })
            .map((gr: any) => ({
              id: gr.id * 1000, // avoid id collision
              date: gr.receipt_date || gr.date || "",
              description: `Goods Receipt ${
                gr.reference_number ? gr.reference_number : "(No Ref)"
              }`,
              debit: gr.total,
              credit: 0,
              balance: 0, // will be calculated below
              type: "purchase",
            }));

          // 2. Get Payments
          const payments = await window.electronAPI.query(
            `SELECT * FROM supplier_payments WHERE supplier_id = ?` +
              (dateFrom ? ` AND payment_date >= ?` : "") +
              (dateTo ? ` AND payment_date <= ?` : "") +
              ` ORDER BY payment_date`,
            [
              selectedSupplier.id,
              ...(dateFrom ? [dateFrom] : []),
              ...(dateTo ? [dateTo] : []),
            ]
          );
          const paymentEntries = (payments || []).map((p: any) => ({
            id: p.id + 100000,
            date: p.payment_date || "",
            description: `Payment ${
              p.reference_number ? p.reference_number : "(No Ref)"
            }`,
            debit: 0,
            credit: typeof p.amount === "number" ? p.amount : 0,
            balance: 0,
            type: "payment",
          }));

          // 3. Get Receipts (refunds/credits from supplier)
          const receipts = await window.electronAPI.query(
            `SELECT * FROM supplier_receipts WHERE supplier_id = ?` +
              (dateFrom ? ` AND receipt_date >= ?` : "") +
              (dateTo ? ` AND receipt_date <= ?` : "") +
              ` ORDER BY receipt_date`,
            [
              selectedSupplier.id,
              ...(dateFrom ? [dateFrom] : []),
              ...(dateTo ? [dateTo] : []),
            ]
          );
          const receiptEntries = (receipts || []).map((r: any) => ({
            id: r.id + 200000,
            date: r.receipt_date || "",
            description: `Receipt ${
              r.reference_number ? r.reference_number : "(No Ref)"
            }`,
            debit: 0,
            credit: typeof r.amount === "number" ? r.amount : 0,
            balance: 0,
            type: "return",
          }));

          // 4. Get Goods Returns
          const returns = await window.electronAPI.query(
            `SELECT * FROM goods_returns WHERE supplier_id = ?` +
              (dateFrom ? ` AND return_date >= ?` : "") +
              (dateTo ? ` AND return_date <= ?` : "") +
              ` ORDER BY return_date`,
            [
              selectedSupplier.id,
              ...(dateFrom ? [dateFrom] : []),
              ...(dateTo ? [dateTo] : []),
            ]
          );
          const returnEntries = (returns || []).map((r: any) => ({
            id: r.id + 300000,
            date: r.return_date || "",
            description: `Goods Return ${
              r.reference_number ? r.reference_number : "(No Ref)"
            }`,
            debit: 0,
            credit: typeof r.total_amount === "number" ? r.total_amount : 0,
            balance: 0,
            type: "return",
          }));

          // Combine and sort all entries by date
          entries = [
            ...supplierGRs,
            ...paymentEntries,
            ...receiptEntries,
            ...returnEntries,
          ].sort(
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
  }, [selectedSupplier, dateFrom, dateTo]);

  const filteredSuppliers = suppliers.filter(
    (supplier) =>
      supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      supplier.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleGenerateStatement = async () => {
    if (!selectedSupplier) return;
    setLoading(true);
    try {
      // Generate PDF
      const doc = new jsPDF();
      doc.setFontSize(16);
      doc.text(`Supplier Statement`, 10, 15);
      doc.setFontSize(12);
      doc.text(`Supplier: ${selectedSupplier.name}`, 10, 25);
      doc.text(`Email: ${selectedSupplier.email}`, 10, 32);
      doc.text(`Phone: ${selectedSupplier.phone}`, 10, 39);
      doc.text(`From: ${dateFrom || "-"}  To: ${dateTo || "-"}`, 10, 46);

      // Table header
      let y = 56;
      doc.setFontSize(10);
      doc.text("Date", 10, y);
      doc.text("Description", 40, y);
      doc.text("Debit", 110, y);
      doc.text("Credit", 130, y);
      doc.text("Balance", 155, y);
      y += 6;

      // Table rows
      statementEntries.forEach((entry) => {
        doc.text(entry.date || "-", 10, y);
        doc.text(entry.description || "-", 40, y);
        doc.text(
          typeof entry.debit === "number" && entry.debit !== 0
            ? entry.debit.toFixed(2)
            : "-",
          110,
          y,
          { align: "right" }
        );
        doc.text(
          typeof entry.credit === "number" && entry.credit !== 0
            ? entry.credit.toFixed(2)
            : "-",
          130,
          y,
          { align: "right" }
        );
        doc.text(
          typeof entry.balance === "number" ? entry.balance.toFixed(2) : "-",
          155,
          y,
          { align: "right" }
        );
        y += 6;
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
      });

      // Save PDF using Electron API
      const pdfBuffer = doc.output("arraybuffer");
      // Suggest a default file name
      const defaultPath = `SupplierStatement-${selectedSupplier.name.replace(
        /\s+/g,
        "_"
      )}.pdf`;
      if (window.electronAPI && (window.electronAPI as any).saveSupplierPDF) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = await (window.electronAPI as any).saveSupplierPDF(
          pdfBuffer,
          defaultPath
        );
        if (result.success) {
          alert(`PDF saved to: ${result.filePath}`);
        } else {
          alert(result.message || "Failed to save PDF");
        }
      } else {
        alert("PDF generation is only supported in the desktop app.");
      }
    } catch (err) {
      alert("Error generating PDF: " + (err as Error).message);
    }
    setLoading(false);
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Supplier Statement</h1>
        <p className="text-gray-600 mt-1">
          View and manage supplier account statements
        </p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Supplier Selection Panel */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 max-h-[70vh] min-h-0 flex flex-col">
          <div className="flex-1 min-h-0 overflow-y-auto p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Select Supplier
            </h2>
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search suppliers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="max-h-96 overflow-y-auto">
              {filteredSuppliers.map((supplier) => (
                <div
                  key={supplier.id}
                  onClick={() => setSelectedSupplier(supplier)}
                  className={
                    "p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors" +
                    (selectedSupplier?.id === supplier.id
                      ? " bg-blue-50 border-blue-200"
                      : "")
                  }
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900">
                        {supplier.name}
                      </h3>
                      <p className="text-sm text-gray-600">{supplier.email}</p>
                      <p className="text-sm text-gray-600">{supplier.phone}</p>
                    </div>
                    <div className="text-right">
                      <span
                        className={
                          "text-sm font-medium" +
                          (supplier.balance > 0
                            ? " text-red-600"
                            : supplier.balance < 0
                            ? " text-green-600"
                            : " text-gray-600")
                        }
                      >
                        KSH{Math.abs(supplier.balance).toFixed(2)}
                      </span>
                      <p className="text-xs text-gray-500">
                        {supplier.balance > 0
                          ? "We Owe"
                          : supplier.balance < 0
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
              {selectedSupplier && (
                <button
                  onClick={handleGenerateStatement}
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <FileText className="w-4 h-4" />
                  {loading ? "Generating..." : "Generate PDF"}
                </button>
              )}
            </div>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto p-6">
            {selectedSupplier ? (
              <>
                <div className="max-h-[70vh] overflow-y-auto space-y-4">
                  <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg flex flex-col md:flex-row md:items-center md:justify-between gap-4 border border-blue-200">
                    <div>
                      <h3 className="font-bold text-xl text-blue-900 mb-1 flex items-center gap-2">
                        {selectedSupplier.name}
                        <span className="inline-block px-2 py-0.5 rounded text-xs font-semibold bg-blue-200 text-blue-800 ml-2">
                          Supplier
                        </span>
                      </h3>
                      <div className="flex flex-col md:flex-row gap-2 text-sm text-blue-800">
                        <span>
                          Email: <b>{selectedSupplier.email}</b>
                        </span>
                        <span>
                          Phone: <b>{selectedSupplier.phone}</b>
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      {selectedSupplier.balance === 0 ? (
                        <span className="text-sm font-semibold text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
                          Settled
                        </span>
                      ) : selectedSupplier.balance > 0 ? (
                        <span className="text-sm font-semibold text-green-700 bg-green-100 px-3 py-1 rounded-full">
                          They Owe You{" "}
                          <b className="ml-1">
                            KSH{selectedSupplier.balance.toFixed(2)}
                          </b>
                        </span>
                      ) : (
                        <span className="text-sm font-semibold text-red-700 bg-red-100 px-3 py-1 rounded-full">
                          You Owe{" "}
                          <b className="ml-1">
                            KSH{Math.abs(selectedSupplier.balance).toFixed(2)}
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
                                  entry.type === "purchase"
                                    ? "bg-red-100 text-red-700"
                                    : entry.type === "payment"
                                    ? "bg-green-100 text-green-700"
                                    : entry.type === "return"
                                    ? "bg-blue-100 text-blue-700"
                                    : "bg-gray-100 text-gray-700"
                                }`}
                              >
                                {entry.type.charAt(0).toUpperCase() +
                                  entry.type.slice(1)}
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
                                    <span className="text-red-600 font-semibold">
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
                  Select a supplier to view their statement
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SupplierStatement;
