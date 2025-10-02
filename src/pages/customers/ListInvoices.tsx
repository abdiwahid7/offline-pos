import React, { useState, useEffect } from "react";
import {
  Search,
  FileText,
  Calendar,
  DollarSign,
  User,
  Eye,
  Download,
  Mail,
} from "lucide-react";
import jsPDF from "jspdf";

interface Invoice {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  date: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  status: "paid" | "partial" | "overdue" | "pending";
  items: number;
  paymentMethod?: string;
}

const ListInvoices: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const tableRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Fetch real invoice data from the sales table
    const fetchInvoices = async () => {
      if (window.electronAPI && window.electronAPI.query) {
        try {
          // Fetch all sales with customer info and item count
          const sales = await window.electronAPI.query(`
            SELECT s.id, s.invoice_number, s.customer_id, c.name as customer_name, s.created_at as date, s.due_date, s.total_amount, s.paid_amount, s.status,
              (SELECT COUNT(*) FROM sale_items si WHERE si.sale_id = s.id) as items, s.payment_method
            FROM sales s
            LEFT JOIN customers c ON s.customer_id = c.id
            ORDER BY s.created_at ASC
          `);
          const invoices: Invoice[] = (sales || []).map((s: any) => {
            // Determine status: paid, partial, overdue, pending
            let status: "paid" | "partial" | "overdue" | "pending" = "pending";
            if (s.status === "paid" || s.paid_amount >= s.total_amount)
              status = "paid";
            else if (s.paid_amount > 0 && s.paid_amount < s.total_amount)
              status = "partial";
            else if (
              s.due_date &&
              new Date(s.due_date) < new Date() &&
              s.paid_amount < s.total_amount
            )
              status = "overdue";
            else status = "pending";
            return {
              id: String(s.id),
              invoiceNumber: s.invoice_number || `INV-${s.id}`,
              customerId: String(s.customer_id),
              customerName: s.customer_name || "Walk-in",
              date: s.date ? s.date.split("T")[0] : "",
              dueDate: s.due_date ? s.due_date.split("T")[0] : "",
              amount: Number(s.total_amount) || 0,
              paidAmount: Number(s.paid_amount) || 0,
              status,
              items: Number(s.items) || 0,
              paymentMethod: s.payment_method || "",
            };
          });
          setInvoices(invoices);
        } catch {
          // Optionally show error
        }
      }
    };
    fetchInvoices();
  }, []);

  // Scroll to bottom after invoices are loaded
  useEffect(() => {
    if (tableRef.current && invoices.length > 0) {
      setTimeout(() => {
        if (tableRef.current) {
          tableRef.current.scrollTop = tableRef.current.scrollHeight;
        }
      }, 500);
    }
  }, [invoices]);

  const filteredInvoices = invoices.filter((invoice) => {
    const matchesSearch =
      invoice.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      invoice.customerName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === "all" || invoice.status === statusFilter;
    const matchesDate =
      dateFilter === "all" ||
      (dateFilter === "today" &&
        invoice.date === new Date().toISOString().split("T")[0]) ||
      (dateFilter === "week" &&
        new Date(invoice.date) >=
          new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)) ||
      (dateFilter === "month" &&
        new Date(invoice.date) >=
          new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));

    return matchesSearch && matchesStatus && matchesDate;
  });

  const sortedInvoices = [...filteredInvoices].sort((a, b) => {
    let aValue: any = a[sortBy as keyof Invoice];
    let bValue: any = b[sortBy as keyof Invoice];

    if (sortBy === "date" || sortBy === "dueDate") {
      aValue = new Date(aValue);
      bValue = new Date(bValue);
    }

    if (aValue < bValue) return sortOrder === "asc" ? -1 : 1;
    if (aValue > bValue) return sortOrder === "asc" ? 1 : -1;
    return 0;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "paid":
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

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    const d = new Date(dateString);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    }
    // Try parsing as YYYY-MM-DD or fallback
    const parts = dateString.split(/[-/]/);
    if (parts.length >= 3) {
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

  const totalInvoices = invoices.length;
  const totalAmount = invoices.reduce(
    (sum, invoice) => sum + invoice.amount,
    0
  );
  const totalPaid = invoices.reduce(
    (sum, invoice) => sum + invoice.paidAmount,
    0
  );
  // Only count outstanding for credit users (not cash)
  const totalOutstanding = invoices
    .filter(
      (invoice) =>
        invoice.paymentMethod && invoice.paymentMethod.toLowerCase() !== "cash"
    )
    .reduce((sum, invoice) => sum + (invoice.amount - invoice.paidAmount), 0);

  // Download invoice as PDF (real)
  const handleDownload = async (invoice: Invoice) => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("Invoice", 14, 20);
    doc.setFontSize(12);
    doc.text(`Invoice Number: ${invoice.invoiceNumber}`, 14, 35);
    doc.text(`Customer: ${invoice.customerName}`, 14, 45);
    doc.text(`Date: ${invoice.date}`, 14, 55);
    doc.text(`Due Date: ${invoice.dueDate}`, 14, 65);
    doc.text(`Amount: $${invoice.amount.toFixed(2)}`, 14, 75);
    doc.text(`Paid: $${invoice.paidAmount.toFixed(2)}`, 14, 85);
    doc.text(`Status: ${invoice.status}`, 14, 95);
    doc.text(`Payment Method: ${invoice.paymentMethod || "N/A"}`, 14, 105);
    doc.text(`Items: ${invoice.items}`, 14, 115);
    // Save to buffer and ask main process to save
    const pdfBuffer = doc.output("arraybuffer");
    // @ts-expect-error savePDF may not be defined in types
    if (window.electronAPI && window.electronAPI.savePDF) {
      // @ts-expect-error savePDF may not be defined in types
      await window.electronAPI.savePDF(
        pdfBuffer,
        `${invoice.invoiceNumber}.pdf`
      );
    } else {
      // fallback for web
      doc.save(`${invoice.invoiceNumber}.pdf`);
    }
  };

  // Send invoice by email (real)
  const handleSendEmail = async (invoice: Invoice) => {
    // @ts-expect-error invoke may not be defined in types
    if (window.electronAPI && window.electronAPI.invoke) {
      // @ts-expect-error invoke may not be defined in types
      const result = await window.electronAPI.invoke(
        "send-invoice-email",
        invoice
      );
      if (result && result.success) {
        alert("Invoice sent by email successfully!");
      } else {
        alert("Failed to send invoice by email.");
      }
    } else {
      alert("Email sending is only available in the desktop app.");
    }
  };

  // View details modal
  const handleViewDetails = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setShowDetails(true);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Invoice Management
        </h1>
        <p className="text-gray-600">View and manage all customer invoices</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <FileText className="h-8 w-8 text-blue-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">
                Total Invoices
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {totalInvoices}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <DollarSign className="h-8 w-8 text-green-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Total Amount</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(totalAmount)}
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
                {formatCurrency(totalPaid)}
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
                {formatCurrency(totalOutstanding)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search invoices..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="paid">Paid</option>
            <option value="partial">Partial</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
          </select>
          <select
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
          <select
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            value={`${sortBy}-${sortOrder}`}
            onChange={(e) => {
              const [field, order] = e.target.value.split("-");
              setSortBy(field);
              setSortOrder(order as "asc" | "desc");
            }}
          >
            <option value="date-desc">Date (Newest)</option>
            <option value="date-asc">Date (Oldest)</option>
            <option value="amount-desc">Amount (High to Low)</option>
            <option value="amount-asc">Amount (Low to High)</option>
            <option value="customerName-asc">Customer (A-Z)</option>
            <option value="customerName-desc">Customer (Z-A)</option>
          </select>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div
          ref={tableRef}
          className="overflow-x-auto max-h-[400px] overflow-y-auto rounded shadow bg-white text-xs md:text-sm"
          style={{ scrollBehavior: "smooth" }}
        >
          <table className="min-w-full divide-y divide-gray-200 text-xs md:text-sm">
            <thead className="bg-gray-50 sticky top-0 z-10">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Invoice
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Due Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Paid
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sortedInvoices.map((invoice) => (
                <tr key={invoice.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 whitespace-nowrap">
                    <div className="flex items-center">
                      <FileText className="h-5 w-5 text-gray-400 mr-2" />
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {invoice.invoiceNumber}
                        </div>
                        <div className="text-sm text-gray-500">
                          {invoice.items} items
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    <div className="flex items-center">
                      <User className="h-5 w-5 text-gray-400 mr-2" />
                      <div className="text-sm font-medium text-gray-900">
                        {invoice.customerName}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                      <div className="text-sm text-gray-900">
                        {formatDate(invoice.date)}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                      <div className="text-sm text-gray-900">
                        {formatDate(invoice.dueDate)}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                    {formatCurrency(invoice.amount)}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                    {formatCurrency(invoice.paidAmount)}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                        invoice.status
                      )}`}
                    >
                      {invoice.status.charAt(0).toUpperCase() +
                        invoice.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button
                        className="text-blue-600 hover:text-blue-900"
                        onClick={() => handleViewDetails(invoice)}
                        aria-label={`View details of invoice ${invoice.invoiceNumber}`}
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        className="text-green-600 hover:text-green-900"
                        onClick={() => handleDownload(invoice)}
                        aria-label={`Download invoice ${invoice.invoiceNumber} as PDF`}
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        className="text-purple-600 hover:text-purple-900"
                        onClick={() => handleSendEmail(invoice)}
                        aria-label={`Send invoice ${invoice.invoiceNumber} by email`}
                      >
                        <Mail className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {sortedInvoices.length === 0 && (
          <div className="text-center py-12">
            <FileText className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">
              No invoices found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Try adjusting your search or filter criteria.
            </p>
          </div>
        )}
      </div>

      {/* Invoice Details Modal */}
      {showDetails && selectedInvoice && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-2xl shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                Invoice Details - {selectedInvoice.invoiceNumber}
              </h3>
              <button
                onClick={() => setShowDetails(false)}
                className="text-gray-400 hover:text-gray-600"
                aria-label="Close invoice details modal"
              >
                &times;
              </button>
            </div>
            <div className="mb-2">
              <strong>Customer:</strong> {selectedInvoice.customerName}
            </div>
            <div className="mb-2">
              <strong>Date:</strong> {formatDate(selectedInvoice.date)}
            </div>
            <div className="mb-2">
              <strong>Due Date:</strong> {formatDate(selectedInvoice.dueDate)}
            </div>
            <div className="mb-2">
              <strong>Amount:</strong> {formatCurrency(selectedInvoice.amount)}
            </div>
            <div className="mb-2">
              <strong>Paid:</strong>{" "}
              {formatCurrency(selectedInvoice.paidAmount)}
            </div>
            <div className="mb-2">
              <strong>Status:</strong>{" "}
              {selectedInvoice.status.charAt(0).toUpperCase() +
                selectedInvoice.status.slice(1)}
            </div>
            <div className="mb-2">
              <strong>Payment Method:</strong>{" "}
              {selectedInvoice.paymentMethod || "N/A"}
            </div>
            <div className="mb-2">
              <strong>Items:</strong> {selectedInvoice.items}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ListInvoices;
