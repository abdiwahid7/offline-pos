import React, { useState, useEffect } from "react";
// import shopInfo from "../../../shopInfo.json";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { fetchSaleItems, SaleItem } from "./fetchSaleItems";
import {
  Search,
  Calendar,
  DollarSign,
  User,
  Receipt,
  Eye,
  Download,
  Printer,
} from "lucide-react";

type Sale = {
  id: number;
  invoiceNumber: string;
  saleDate: string;
  totalAmount: number;
  paidAmount: number;
  changeAmount: number;
  items: number;
  cashier: string;
  status: string;
  customerName: string;
};

const CashSalesList: React.FC = () => {
  const [sales, setSales] = useState<Sale[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [cashierFilter, setCashierFilter] = useState("all");
  const [sortBy, setSortBy] = useState<
    "invoiceNumber" | "customerName" | "saleDate" | "totalAmount" | "paidAmount"
  >("saleDate");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  useEffect(() => {
    // Fetch cash sales from the database (only cash sales)
    if (window.electronAPI && window.electronAPI.query) {
      window.electronAPI
        .query(
          `SELECT s.id, s.invoice_number AS invoiceNumber, s.created_at AS saleDate, s.total_amount AS totalAmount, s.paid_amount AS paidAmount, s.change_amount AS changeAmount,
       (SELECT COALESCE(SUM(si.quantity), 0) FROM sale_items si WHERE si.sale_id = s.id) as items,
       u.username as cashier, s.status, c.name as customerName
     FROM sales s
     LEFT JOIN customers c ON s.customer_id = c.id
     LEFT JOIN users u ON s.user_id = u.id
     WHERE s.payment_method = 'cash'
     ORDER BY s.created_at DESC`
        )
        .then((rows: Sale[]) => {
          setSales(rows || []);
        });
    }
  }, []);

  // Filtering
  const filteredSales = sales.filter((sale) => {
    const matchesSearch =
      sale.invoiceNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (sale.customerName || "")
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      (sale.cashier || "").toLowerCase().includes(searchTerm.toLowerCase());

    // Robust date filter
    let matchesDate = true;
    if (dateFilter !== "all") {
      let saleDateObj = new Date(sale.saleDate);
      if (isNaN(saleDateObj.getTime())) {
        // Try parsing as YYYY-MM-DD or fallback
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

    // Cashier filter
    const matchesCashier =
      cashierFilter === "all" || sale.cashier === cashierFilter;

    return matchesSearch && matchesDate && matchesCashier;
  });

  // Sorting
  const sortedSales = [...filteredSales].sort((a, b) => {
    let valA = a[sortBy];
    let valB = b[sortBy];
    if (sortBy === "totalAmount" || sortBy === "paidAmount") {
      valA = Number(valA);
      valB = Number(valB);
    } else if (sortBy === "saleDate") {
      valA = new Date(valA).getTime();
      valB = new Date(valB).getTime();
    } else {
      valA = (valA || "").toString().toLowerCase();
      valB = (valB || "").toString().toLowerCase();
    }
    if (valA < valB) return sortDir === "asc" ? -1 : 1;
    if (valA > valB) return sortDir === "asc" ? 1 : -1;
    return 0;
  });

  // Helpers
  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount || 0);
  const formatDate = (dateString: string) => {
    const d = new Date(dateString);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    }
    // Try parsing as YYYY-MM-DD or fallback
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
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [showModal, setShowModal] = useState(false);

  const handleView = (sale: Sale) => {
    setSelectedSale(sale);
    setShowModal(true);
  };

  // Generate PDF invoice with dynamic store info
  const generateInvoicePDF = async (
    sale: Sale,
    action: "download" | "print"
  ) => {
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
    doc.text(`Invoice #: ${sale.invoiceNumber}`, 14, 41);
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
        `$${item.price.toFixed(2)}`,
        `$${item.total.toFixed(2)}`,
      ]),
      theme: "grid",
      headStyles: { fillColor: [41, 128, 185] },
      styles: { fontSize: 10 },
    });

    // Totals
    // @ts-ignore: lastAutoTable is added by autotable
    const finalY = (doc as any).lastAutoTable
      ? (doc as any).lastAutoTable.finalY
      : 65 + items.length * 8;
    doc.setFontSize(12);
    doc.text(`Subtotal: ${formatCurrency(sale.totalAmount)}`, 14, finalY + 10);
    doc.text(`Paid: ${formatCurrency(sale.paidAmount)}`, 14, finalY + 17);
    doc.text(`Change: ${formatCurrency(sale.changeAmount)}`, 14, finalY + 24);

    // Download or print
    if (action === "download") {
      doc.save(`Invoice-${sale.invoiceNumber}.pdf`);
    } else {
      // Print: open in new window and trigger print
      const pdfBlob = doc.output("bloburl");
      const printWindow = window.open(pdfBlob, "_blank");
      if (printWindow) {
        printWindow.onload = () => printWindow.print();
      }
    }
  };

  const handleDownload = (sale: Sale) => {
    generateInvoicePDF(sale, "download");
  };

  const handlePrint = (sale: Sale) => {
    generateInvoicePDF(sale, "print");
  };

  // UI
  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Cash Sales List
        </h1>
        <p className="text-gray-600">View and manage all cash transactions</p>
      </div>
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded shadow p-4 flex items-center gap-3">
          <Receipt className="w-8 h-8 text-blue-500" />
          <div>
            <div className="text-lg font-bold">{sales.length}</div>
            <div className="text-xs text-gray-500">Total Sales</div>
          </div>
        </div>
        <div className="bg-white rounded shadow p-4 flex items-center gap-3">
          <DollarSign className="w-8 h-8 text-green-500" />
          <div>
            <div className="text-lg font-bold">
              {formatCurrency(
                sales.reduce((sum, s) => sum + (s.totalAmount || 0), 0)
              )}
            </div>
            <div className="text-xs text-gray-500">Total Amount</div>
          </div>
        </div>
        <div className="bg-white rounded shadow p-4 flex items-center gap-3">
          <DollarSign className="w-8 h-8 text-indigo-500" />
          <div>
            <div className="text-lg font-bold">
              {formatCurrency(
                sales.reduce((sum, s) => sum + (s.paidAmount || 0), 0)
              )}
            </div>
            <div className="text-xs text-gray-500">Total Paid</div>
          </div>
        </div>
        <div className="bg-white rounded shadow p-4 flex items-center gap-3">
          <DollarSign className="w-8 h-8 text-yellow-500" />
          <div>
            <div className="text-lg font-bold">
              {formatCurrency(
                sales.reduce((sum, s) => sum + (s.changeAmount || 0), 0)
              )}
            </div>
            <div className="text-xs text-gray-500">Total Change</div>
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
            placeholder="Search by invoice, customer, cashier..."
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
          <User className="w-5 h-5 text-gray-400 ml-4" />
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
      <div className="overflow-x-auto max-h-[400px] overflow-y-auto rounded shadow bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th
                className="p-2 text-left cursor-pointer"
                onClick={() => {
                  setSortBy("invoiceNumber");
                  setSortDir(
                    sortBy === "invoiceNumber" && sortDir === "asc"
                      ? "desc"
                      : "asc"
                  );
                }}
              >
                Invoice #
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
                Total
              </th>
              <th
                className="p-2 text-right cursor-pointer"
                onClick={() => {
                  setSortBy("paidAmount");
                  setSortDir(
                    sortBy === "paidAmount" && sortDir === "asc"
                      ? "desc"
                      : "asc"
                  );
                }}
              >
                Paid
              </th>
              <th className="p-2 text-right">Change</th>
              <th className="p-2 text-center">Items</th>
              <th className="p-2 text-center">Cashier</th>
              <th className="p-2 text-center">Status</th>
              <th className="p-2 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sortedSales.map((sale) => (
              <tr key={sale.id} className="border-b hover:bg-gray-50">
                <td className="p-2 font-mono">{sale.invoiceNumber}</td>
                <td className="p-2">{sale.customerName}</td>
                <td className="p-2">{formatDate(sale.saleDate)}</td>
                <td className="p-2 text-right">
                  {formatCurrency(sale.totalAmount)}
                </td>
                <td className="p-2 text-right">
                  {formatCurrency(sale.paidAmount)}
                </td>
                <td className="p-2 text-right">
                  {formatCurrency(sale.changeAmount)}
                </td>
                <td className="p-2 text-center">{sale.items}</td>
                <td className="p-2 text-center">{sale.cashier}</td>
                <td className="p-2 text-center">
                  <span
                    className={`px-2 py-1 rounded text-xs font-semibold ${
                      sale.status === "completed"
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {sale.status}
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
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {sortedSales.length === 0 && (
          <div className="p-8 text-center text-gray-400">
            No cash sales found.
          </div>
        )}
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
            <h2 className="text-lg font-bold mb-4">Sale Details</h2>
            <div className="space-y-2">
              <div>
                <strong>Invoice #:</strong> {selectedSale.invoiceNumber}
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
                <strong>Paid:</strong> {formatCurrency(selectedSale.paidAmount)}
              </div>
              <div>
                <strong>Change:</strong>{" "}
                {formatCurrency(selectedSale.changeAmount)}
              </div>
              <div>
                <strong>Items:</strong> {selectedSale.items}
              </div>
              <div>
                <strong>Cashier:</strong> {selectedSale.cashier}
              </div>
              <div>
                <strong>Status:</strong> {selectedSale.status}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CashSalesList;
