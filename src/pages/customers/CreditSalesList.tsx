import React, { useState, useEffect } from "react";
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

type CreditSale = {
  id: number;
  invoiceNumber: string;
  customerId: number | null;
  customerName: string;
  saleDate: string;
  totalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  items: number;
  cashier: string;
  status: "completed" | "partial" | "overdue" | "pending";
  dueDate: string;
};

const CreditSalesList: React.FC = () => {
  const [sales, setSales] = useState<CreditSale[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [cashierFilter, setCashierFilter] = useState("all");
  const [sortBy, setSortBy] = useState<
    | "invoiceNumber"
    | "customerName"
    | "saleDate"
    | "totalAmount"
    | "outstandingAmount"
  >("saleDate");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [loading, setLoading] = useState(true);
  const [selectedSale, setSelectedSale] = useState<CreditSale | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [saleItems, setSaleItems] = useState<SaleItem[]>([]);

  useEffect(() => {
    loadCreditSales();
  }, []);

  const loadCreditSales = async () => {
    setLoading(true);
    try {
      if (window.electronAPI && window.electronAPI.query) {
        // First, check what payment methods exist
        const paymentMethods = await window.electronAPI.query(`
          SELECT DISTINCT payment_method FROM sales
        `);
        console.log("Available payment methods:", paymentMethods);

        // Try fetching credit sales
        let result = await window.electronAPI.query(`
          SELECT s.id, s.invoice_number AS invoiceNumber, s.created_at AS saleDate, s.total_amount AS totalAmount, s.paid_amount AS paidAmount, s.due_date AS dueDate,
                 (s.total_amount - s.paid_amount) as outstandingAmount,
                 (SELECT COALESCE(SUM(si.quantity), 0) FROM sale_items si WHERE si.sale_id = s.id) as items,
                 u.username as cashier, c.name as customerName,
                 CASE
                   WHEN s.paid_amount >= s.total_amount THEN 'completed'
                   WHEN s.paid_amount > 0 THEN 'partial'
                   WHEN s.due_date IS NOT NULL AND DATE(s.due_date) < DATE('now') AND s.paid_amount < s.total_amount THEN 'overdue'
                   ELSE 'pending'
                 END as status
          FROM sales s
          LEFT JOIN customers c ON s.customer_id = c.id
          LEFT JOIN users u ON s.user_id = u.id
          WHERE s.payment_method = 'credit'
          ORDER BY s.created_at DESC
        `);
        console.log("Credit sales query result:", result);

        // If no results with 'credit', try alternative approaches
        if (!result || result.length === 0) {
          console.log(
            "No sales with payment_method='credit', trying alternative query..."
          );
          result = await window.electronAPI.query(`
            SELECT s.id, s.invoice_number AS invoiceNumber, s.created_at AS saleDate, s.total_amount AS totalAmount, s.paid_amount AS paidAmount, s.due_date AS dueDate,
                   (s.total_amount - s.paid_amount) as outstandingAmount,
                   (SELECT COALESCE(SUM(si.quantity), 0) FROM sale_items si WHERE si.sale_id = s.id) as items,
                   u.username as cashier, c.name as customerName, s.payment_method,
                   CASE
                     WHEN s.paid_amount >= s.total_amount THEN 'completed'
                     WHEN s.paid_amount > 0 THEN 'partial'
                     WHEN s.due_date IS NOT NULL AND DATE(s.due_date) < DATE('now') AND s.paid_amount < s.total_amount THEN 'overdue'
                     ELSE 'pending'
                   END as status
            FROM sales s
            LEFT JOIN customers c ON s.customer_id = c.id
            LEFT JOIN users u ON s.user_id = u.id
            WHERE s.customer_id IS NOT NULL AND s.paid_amount < s.total_amount
            ORDER BY s.created_at DESC
          `);
          console.log(
            "Alternative query result (unpaid sales with customers):",
            result
          );
        }

        const salesData: CreditSale[] = (result || []).map((sale: any) => ({
          id: sale.id,
          invoiceNumber: sale.invoiceNumber || `CR-${sale.id}`,
          customerId: sale.customer_id,
          customerName: sale.customerName || "Walk-in",
          saleDate: sale.saleDate ? sale.saleDate.split("T")[0] : "",
          totalAmount: Number(sale.totalAmount) || 0,
          paidAmount: Number(sale.paidAmount) || 0,
          outstandingAmount: Number(sale.outstandingAmount) || 0,
          items: Number(sale.items) || 0,
          cashier: sale.cashier || "",
          status: sale.status || "pending",
          dueDate: sale.dueDate ? sale.dueDate.split("T")[0] : "",
        }));
        console.log("Processed sales data:", salesData);
        setSales(salesData);
      }
    } catch (error) {
      console.error("Error loading credit sales:", error);
    } finally {
      setLoading(false);
    }
  };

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

    const matchesStatus =
      statusFilter === "all" || sale.status === statusFilter;
    const matchesCashier =
      cashierFilter === "all" || sale.cashier === cashierFilter;

    return matchesSearch && matchesDate && matchesStatus && matchesCashier;
  });

  // Sorting
  const sortedSales = [...filteredSales].sort((a, b) => {
    let valA = a[sortBy];
    let valB = b[sortBy];
    if (sortBy === "totalAmount" || sortBy === "outstandingAmount") {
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
  const handleView = async (sale: CreditSale) => {
    setSelectedSale(sale);
    const items = await fetchSaleItems(sale.id);
    setSaleItems(items);
    setShowModal(true);
  };

  // Generate PDF invoice with dynamic store info
  const generateInvoicePDF = async (
    sale: CreditSale,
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
    doc.text(`Due Date: ${formatDate(sale.dueDate)}`, 14, 53);
    doc.text(`Cashier: ${sale.cashier}`, 14, 59);
    doc.text(`Customer: ${sale.customerName || "N/A"}`, 14, 65);

    // Table
    autoTable(doc, {
      startY: 71,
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
    // @ts-expect-error: lastAutoTable is added by autotable
    const finalY = (doc as any).lastAutoTable
      ? (doc as any).lastAutoTable.finalY
      : 71 + items.length * 8;
    doc.setFontSize(12);
    doc.text(`Total: ${formatCurrency(sale.totalAmount)}`, 14, finalY + 10);
    doc.text(`Paid: ${formatCurrency(sale.paidAmount)}`, 14, finalY + 17);
    doc.text(
      `Outstanding: ${formatCurrency(sale.outstandingAmount)}`,
      14,
      finalY + 24
    );

    // Download or print
    if (action === "download") {
      doc.save(`CreditInvoice-${sale.invoiceNumber}.pdf`);
    } else {
      const pdfBlob = doc.output("bloburl");
      const printWindow = window.open(pdfBlob, "_blank");
      if (printWindow) {
        printWindow.onload = () => printWindow.print();
      }
    }
  };

  const handleDownload = (sale: CreditSale) => {
    generateInvoicePDF(sale, "download");
  };

  const handlePrint = (sale: CreditSale) => {
    generateInvoicePDF(sale, "print");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "text-green-600 bg-green-100";
      case "partial":
        return "text-yellow-600 bg-yellow-100";
      case "overdue":
        return "text-red-600 bg-red-100";
      case "pending":
        return "text-blue-600 bg-blue-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Credit Sales List
        </h1>
        <p className="text-gray-600">View and manage all credit transactions</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <Receipt className="h-8 w-8 text-blue-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Total Sales</p>
              <p className="text-2xl font-bold text-gray-900">{sales.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <DollarSign className="h-8 w-8 text-green-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Total Amount</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(
                  sales.reduce((sum, s) => sum + (s.totalAmount || 0), 0)
                )}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <DollarSign className="h-8 w-8 text-blue-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Total Paid</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(
                  sales.reduce((sum, s) => sum + (s.paidAmount || 0), 0)
                )}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <DollarSign className="h-8 w-8 text-red-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Outstanding</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(
                  sales.reduce((sum, s) => sum + (s.outstandingAmount || 0), 0)
                )}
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
          <select
            className="border rounded px-2 py-1"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="completed">Completed</option>
            <option value="partial">Partial</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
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
                  setSortBy("outstandingAmount");
                  setSortDir(
                    sortBy === "outstandingAmount" && sortDir === "asc"
                      ? "desc"
                      : "asc"
                  );
                }}
              >
                Outstanding
              </th>
              <th className="p-2 text-center">Status</th>
              <th className="p-2 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-gray-400">
                  Loading credit sales...
                </td>
              </tr>
            ) : sortedSales.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-gray-400">
                  No credit sales found.
                </td>
              </tr>
            ) : (
              sortedSales.map((sale) => (
                <tr key={sale.id} className="border-b hover:bg-gray-50">
                  <td className="p-2 font-mono">{sale.invoiceNumber}</td>
                  <td className="p-2">{sale.customerName}</td>
                  <td className="p-2">{formatDate(sale.saleDate)}</td>
                  <td className="p-2 text-right">
                    {formatCurrency(sale.totalAmount)}
                  </td>
                  <td className="p-2 text-right text-red-600">
                    {formatCurrency(sale.outstandingAmount)}
                  </td>
                  <td className="p-2 text-center">
                    <span
                      className={`px-2 py-1 rounded text-xs font-semibold ${getStatusColor(
                        sale.status
                      )}`}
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
                      className="text-green-600 hover:text-green-900"
                      title="Download"
                      onClick={() => handleDownload(sale)}
                    >
                      <Download className="w-4 h-4" />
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
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Total Outstanding Summary */}
      <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <DollarSign className="h-6 w-6 text-red-600 mr-2" />
            <span className="text-lg font-semibold text-red-800">
              Total Outstanding Amount
            </span>
          </div>
          <span className="text-2xl font-bold text-red-600">
            {formatCurrency(
              sortedSales.reduce(
                (sum, s) => sum + (s.outstandingAmount || 0),
                0
              )
            )}
          </span>
        </div>
      </div>

      {/* View Sale Modal */}
      {showModal && selectedSale && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 text-xl"
              onClick={() => setShowModal(false)}
              title="Close"
            >
              &times;
            </button>
            <h2 className="text-lg font-bold mb-4">Credit Sale Details</h2>
            <div className="space-y-2 mb-4">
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
                <strong>Due Date:</strong> {formatDate(selectedSale.dueDate)}
              </div>
              <div>
                <strong>Total:</strong>{" "}
                {formatCurrency(selectedSale.totalAmount)}
              </div>
              <div>
                <strong>Paid:</strong> {formatCurrency(selectedSale.paidAmount)}
              </div>
              <div>
                <strong>Outstanding:</strong>{" "}
                {formatCurrency(selectedSale.outstandingAmount)}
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
            <h3 className="text-md font-semibold mb-2">Items Sold</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm border">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="p-2 text-left">Item</th>
                    <th className="p-2 text-right">Qty</th>
                    <th className="p-2 text-right">Price</th>
                    <th className="p-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {saleItems.map((item, index) => (
                    <tr key={index} className="border-b">
                      <td className="p-2">{item.item_name}</td>
                      <td className="p-2 text-right">{item.quantity}</td>
                      <td className="p-2 text-right">
                        {formatCurrency(item.price)}
                      </td>
                      <td className="p-2 text-right">
                        {formatCurrency(item.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreditSalesList;
