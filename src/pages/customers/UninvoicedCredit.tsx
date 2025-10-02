import React, { useState, useEffect } from "react";
import {
  AlertTriangle,
  Calendar,
  FileText,
  Receipt,
  Search,
  Eye,
  Printer,
  DollarSign,
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { fetchSaleItems, SaleItem } from "./fetchSaleItems";

interface UninvoicedSale {
  id: number;
  saleNumber: string;
  customerId: number;
  customerName: string;
  saleDate: string;
  totalAmount: number;
  items: number;
  cashier: string;
  daysSinceCreated: number;
}

const UninvoicedCredit: React.FC = () => {
  const [sales, setSales] = useState<UninvoicedSale[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [cashierFilter, setCashierFilter] = useState("all");
  const [sortBy, setSortBy] = useState<
    | "saleNumber"
    | "customerName"
    | "saleDate"
    | "totalAmount"
    | "daysSinceCreated"
  >("saleDate");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [loading, setLoading] = useState(true);
  const [selectedSale, setSelectedSale] = useState<UninvoicedSale | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const loadUninvoicedSales = async () => {
      setLoading(true);
      try {
        if (window.electronAPI) {
          const result = await window.electronAPI.query(`
            SELECT s.*, c.name as customer_name, u.username as cashier,
                   COUNT(si.id) as items,
                   julianday('now') - julianday(s.created_at) as days_since_created
            FROM sales s
            LEFT JOIN customers c ON s.customer_id = c.id
            LEFT JOIN users u ON s.user_id = u.id
            LEFT JOIN sale_items si ON s.id = si.sale_id
            WHERE s.payment_method = 'credit' AND s.invoice_number IS NULL
            GROUP BY s.id
            ORDER BY s.created_at DESC
          `);

          const salesData: UninvoicedSale[] = result.map(
            (sale: Record<string, unknown>) => ({
              id: sale.id,
              saleNumber: `SALE-${sale.id}`,
              customerId: sale.customer_id,
              customerName: sale.customer_name || "Walk-in Customer",
              saleDate:
                typeof sale.created_at === "string"
                  ? sale.created_at.split("T")[0]
                  : "",
              totalAmount: sale.total_amount,
              items: sale.items,
              cashier: sale.cashier,
              daysSinceCreated: Math.floor(
                typeof sale.days_since_created === "number"
                  ? sale.days_since_created
                  : 0
              ),
            })
          );

          setSales(salesData);
        }
      } catch (error) {
        console.error("Error loading uninvoiced sales:", error);
      } finally {
        setLoading(false);
      }
    };

    loadUninvoicedSales();
  }, []);

  // Filtering
  const filteredSales = sales.filter((sale) => {
    const matchesSearch =
      sale.saleNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (sale.customerName || "")
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      (sale.cashier || "").toLowerCase().includes(searchTerm.toLowerCase());

    // Robust date filter
    let matchesDate = true;
    if (dateFilter !== "all") {
      let saleDateObj = new Date(sale.saleDate);
      if (isNaN(saleDateObj.getTime())) {
        const parts = sale.saleDate?.split(/[-/]/);
        if (parts && parts.length >= 3) {
          saleDateObj = new Date(
            Number(parts[0]),
            Number(parts[1]) - 1,
            Number(parts[2])
          );
        }
      }
      const now = new Date();
      if (dateFilter === "today") {
        matchesDate = saleDateObj.toDateString() === now.toDateString();
      } else if (dateFilter === "week") {
        const weekAgo = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() - 7
        );
        matchesDate = saleDateObj >= weekAgo && saleDateObj <= now;
      } else if (dateFilter === "month") {
        matchesDate =
          saleDateObj.getMonth() === now.getMonth() &&
          saleDateObj.getFullYear() === now.getFullYear();
      }
    }

    const matchesCashier =
      cashierFilter === "all" || sale.cashier === cashierFilter;

    return matchesSearch && matchesDate && matchesCashier;
  });

  // Sorting
  const sortedSales = [...filteredSales].sort((a, b) => {
    let valA = a[sortBy];
    let valB = b[sortBy];
    if (sortBy === "totalAmount") {
      valA = Number(valA);
      valB = Number(valB);
    } else if (sortBy === "saleDate") {
      valA = new Date(valA).getTime();
      valB = new Date(valB).getTime();
    } else if (sortBy === "daysSinceCreated") {
      valA = Number(valA);
      valB = Number(valB);
    } else {
      valA = (valA || "").toString().toLowerCase();
      valB = (valB || "").toString().toLowerCase();
    }
    if (valA < valB) return sortDir === "asc" ? -1 : 1;
    if (valA > valB) return sortDir === "asc" ? 1 : -1;
    return 0;
  });

  // Helpers
  const formatCurrency = (amount: number) => `KSH${(amount || 0).toFixed(2)}`;

  const formatDate = (dateString: string) => {
    const d = new Date(dateString);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    }
    const parts = dateString?.split(/[-/]/);
    if (parts && parts.length >= 3) {
      const d2 = new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2])
      );
      if (!isNaN(d2.getTime())) {
        return d2.toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        });
      }
    }
    return "";
  };

  // Unique cashiers for filter dropdown
  const cashiers = Array.from(
    new Set(sales.map((s) => s.cashier).filter(Boolean))
  );

  // Action handlers
  const handleView = (sale: UninvoicedSale) => {
    setSelectedSale(sale);
    setShowModal(true);
  };

  // Generate PDF invoice with dynamic store info
  const generateInvoicePDF = async (sale: UninvoicedSale, action: "print") => {
    const items: SaleItem[] = await fetchSaleItems(sale.id);
    let storeInfo = { name: "", address: "", phone: "", location: "" };
    if (window.electronAPI?.getStoreSettings) {
      const store = await window.electronAPI.getStoreSettings();
      storeInfo = {
        name: store.name || "",
        address: store.address || "",
        phone: store.phone || "",
        location: store.location || "",
      };
    }
    const doc = new jsPDF();

    // Shop Info Header
    doc.setFontSize(16);
    doc.text(storeInfo.name, 14, 16);
    doc.setFontSize(10);
    doc.text(`Address: ${storeInfo.address}`, 14, 22);
    doc.text(`Phone: ${storeInfo.phone}`, 14, 27);
    doc.text(`Location: ${storeInfo.location}`, 14, 32);

    // Invoice Info
    doc.setFontSize(12);
    doc.text(`Sale #: ${sale.saleNumber}`, 14, 41);
    doc.text(`Date: ${formatDate(sale.saleDate)}`, 14, 47);
    doc.text(`Cashier: ${sale.cashier}`, 14, 53);
    doc.text(`Customer: ${sale.customerName || "N/A"}`, 14, 59);

    // Table
    autoTable(doc, {
      startY: 65,
      head: [["Item", "Qty", "Price", "Total"]],
      body: items.map((item) => [
        item.item_name,
        item.quantity,
        `KSH${item.price.toFixed(2)}`,
        `KSH${item.total.toFixed(2)}`,
      ]),
      theme: "grid",
      headStyles: { fillColor: [41, 128, 185] },
      styles: { fontSize: 10 },
    });

    // Totals
    // lastAutoTable is added by autotable
    const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } })
      .lastAutoTable
      ? (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
          .finalY
      : 65 + items.length * 8;
    doc.setFontSize(12);
    doc.text(`Total: ${formatCurrency(sale.totalAmount)}`, 14, finalY + 10);

    // Print only
    const pdfBlob = doc.output("bloburl");
    const printWindow = window.open(pdfBlob, "_blank");
    if (printWindow) {
      printWindow.onload = () => printWindow.print();
    }
  };

  const handlePrint = (sale: UninvoicedSale) => {
    generateInvoicePDF(sale, "print");
  };

  const totalAmount = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <div className="flex items-center mb-4">
          <AlertTriangle className="text-yellow-600 mr-2" size={24} />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Uninvoiced Credit Sales
            </h1>
            <p className="text-gray-600">
              Credit sales that haven't been converted to invoices yet
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center">
            <div className="bg-yellow-100 p-3 rounded-full">
              <FileText className="text-yellow-600" size={20} />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">
                Uninvoiced Sales
              </p>
              <p className="text-xl font-bold text-gray-900">{sales.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center">
            <div className="bg-red-100 p-3 rounded-full">
              <DollarSign className="text-red-600" size={20} />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Total Amount</p>
              <p className="text-xl font-bold text-gray-900">
                {formatCurrency(totalAmount)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center">
            <div className="bg-blue-100 p-3 rounded-full">
              <Calendar className="text-blue-600" size={20} />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Oldest Sale</p>
              <p className="text-xl font-bold text-gray-900">
                {sales.length > 0
                  ? Math.max(...sales.map((s) => s.daysSinceCreated))
                  : 0}{" "}
                days
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center">
            <div className="bg-green-100 p-3 rounded-full">
              <Receipt className="text-green-600" size={20} />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">
                Filtered Results
              </p>
              <p className="text-xl font-bold text-gray-900">
                {sortedSales.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4 gap-4">
        <div className="flex gap-2 items-center">
          <Search className="w-5 h-5 text-gray-400" />
          <input
            type="text"
            className="border rounded px-3 py-2 w-64"
            placeholder="Search by sale number, customer, cashier..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2 items-center">
          <Calendar className="w-5 h-5 text-gray-400" />
          <select
            className="border rounded px-2 py-1"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
          <select
            className="border rounded px-2 py-1"
            value={cashierFilter}
            onChange={(e) => setCashierFilter(e.target.value)}
          >
            <option value="all">All Cashiers</option>
            {cashiers.map((cashier) => (
              <option key={cashier} value={cashier}>
                {cashier}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table - Scrollable List */}
      <div className="overflow-x-auto max-h-[600px] overflow-y-auto rounded shadow bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-100 sticky top-0">
            <tr>
              <th
                className="p-2 text-left cursor-pointer"
                onClick={() => {
                  setSortBy("saleNumber");
                  setSortDir(
                    sortBy === "saleNumber" && sortDir === "asc"
                      ? "desc"
                      : "asc"
                  );
                }}
              >
                Sale #
              </th>
              <th
                className="p-2 text-left cursor-pointer"
                onClick={() => {
                  setSortBy("customerName");
                  setSortDir(
                    sortBy === "customerName" && sortDir === "asc"
                      ? "desc"
                      : "asc"
                  );
                }}
              >
                Customer
              </th>
              <th
                className="p-2 text-left cursor-pointer"
                onClick={() => {
                  setSortBy("saleDate");
                  setSortDir(
                    sortBy === "saleDate" && sortDir === "asc" ? "desc" : "asc"
                  );
                }}
              >
                Date
              </th>
              <th
                className="p-2 text-right cursor-pointer"
                onClick={() => {
                  setSortBy("totalAmount");
                  setSortDir(
                    sortBy === "totalAmount" && sortDir === "asc"
                      ? "desc"
                      : "asc"
                  );
                }}
              >
                Amount
              </th>
              <th
                className="p-2 text-center cursor-pointer"
                onClick={() => {
                  setSortBy("daysSinceCreated");
                  setSortDir(
                    sortBy === "daysSinceCreated" && sortDir === "asc"
                      ? "desc"
                      : "asc"
                  );
                }}
              >
                Days Pending
              </th>
              <th className="p-2 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-gray-400">
                  Loading uninvoiced credit sales...
                </td>
              </tr>
            ) : sortedSales.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-gray-400">
                  No uninvoiced credit sales found.
                </td>
              </tr>
            ) : (
              sortedSales.map((sale) => (
                <tr key={sale.id} className="border-b hover:bg-gray-50">
                  <td className="p-2 font-mono">{sale.saleNumber}</td>
                  <td className="p-2">{sale.customerName}</td>
                  <td className="p-2">{formatDate(sale.saleDate)}</td>
                  <td className="p-2 text-right">
                    {formatCurrency(sale.totalAmount)}
                  </td>
                  <td className="p-2 text-center">
                    <span
                      className={`px-2 py-1 rounded text-xs font-semibold ${
                        sale.daysSinceCreated > 7
                          ? "text-red-600 bg-red-100"
                          : sale.daysSinceCreated > 3
                          ? "text-yellow-600 bg-yellow-100"
                          : "text-green-600 bg-green-100"
                      }`}
                    >
                      {sale.daysSinceCreated} days
                    </span>
                  </td>
                  <td className="p-2 text-center flex gap-2 justify-center">
                    <button
                      className="text-blue-600 hover:text-blue-900"
                      title="View"
                      onClick={() => handleView(sale)}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      className="text-gray-600 hover:text-gray-900"
                      title="Print"
                      onClick={() => handlePrint(sale)}
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                    <button className="bg-blue-600 text-white px-2 py-1 rounded text-xs hover:bg-blue-700">
                      Create Invoice
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* View Sale Modal */}
      {showModal && selectedSale && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 text-xl"
              onClick={() => setShowModal(false)}
              title="Close"
            >
              &times;
            </button>
            <h2 className="text-lg font-bold mb-4">
              Uninvoiced Credit Sale Details
            </h2>
            <div className="space-y-2">
              <div>
                <strong>Sale #:</strong> {selectedSale.saleNumber}
              </div>
              <div>
                <strong>Customer:</strong> {selectedSale.customerName || "N/A"}
              </div>
              <div>
                <strong>Date:</strong> {formatDate(selectedSale.saleDate)}
              </div>
              <div>
                <strong>Total:</strong>{" "}
                {formatCurrency(selectedSale.totalAmount)}
              </div>
              <div>
                <strong>Items:</strong> {selectedSale.items}
              </div>
              <div>
                <strong>Cashier:</strong> {selectedSale.cashier}
              </div>
              <div>
                <strong>Days Pending:</strong> {selectedSale.daysSinceCreated}{" "}
                days
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UninvoicedCredit;
