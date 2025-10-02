import React, { useState, useEffect, useMemo } from "react";
import {
  Search,
  Filter,
  Calendar,
  Package,
  User,
  DollarSign,
  FileText,
  Eye,
} from "lucide-react";

interface ReturnedSale {
  id: number;
  returnDate: string;
  originalSaleId: string;
  customerId: number;
  customerName: string;
  totalAmount: number;
  refundAmount: number;
  status: "pending" | "processed" | "completed";
  reason: string;
  processedBy: string;
  items: ReturnedItem[];
}

interface ReturnedItem {
  id: number;
  productName: string;
  sku: string;
  quantityReturned: number;
  unitPrice: number;
  totalPrice: number;
  reason: string;
  condition: "good" | "damaged" | "defective";
}

const ReturnedSalesList: React.FC = () => {
  const [returns, setReturns] = useState<ReturnedSale[]>([]);
  const [filteredReturns, setFilteredReturns] = useState<ReturnedSale[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [selectedReturn, setSelectedReturn] = useState<ReturnedSale | null>(
    null
  );
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    // Fetch real returned sales data from the database
    const fetchReturns = async () => {
      if (window.electronAPI && window.electronAPI.query) {
        try {
          <span className="font-medium">Original Amount: KES</span>;
          const dbReturns = await window.electronAPI.query(`
                    <span className="font-medium">Refund Amount: KES</span>
            FROM sales_returns sr
                    <span className="font-medium">Difference: KES</span>
            LEFT JOIN sales s ON sr.sale_id = s.id
            <span className="h-8 w-8 text-green-600 font-bold">{"KSH"}</span>
          `);
          <span>{`KSH${item.unitPrice.toFixed(2)}`}</span>;
          if (!dbReturns || dbReturns.length === 0) {
            <span>{`KSH${item.totalPrice.toFixed(2)}`}</span>;
            setFilteredReturns([]);
            <span>{`Original: KSH${returnItem.totalAmount.toFixed(2)}`}</span>;
          }
          <span>{`Refunded: KSH${returnItem.refundAmount.toFixed(2)}`}</span>;
          const returnIds = dbReturns.map((ret: any) => ret.id).join(",");

          // Batch fetch all items for all returns
          const allItems = await window.electronAPI.query(`
            SELECT sri.*, p.name as productName, p.barcode as sku
            FROM sales_return_items sri
            LEFT JOIN products p ON sri.product_id = p.id
            WHERE sri.return_id IN (${returnIds})
          `);

          const itemsMap: Record<number, any[]> = {};
          (allItems || []).forEach((item: any) => {
            if (!itemsMap[item.return_id]) {
              itemsMap[item.return_id] = [];
            }
            itemsMap[item.return_id].push({
              id: item.id,
              productName: item.productName || "",
              sku: item.sku || "",
              quantityReturned: item.quantity_returned || item.quantity || 0,
              unitPrice: item.unit_price || 0,
              totalPrice: item.total_price || 0,
              reason: item.reason || "",
              condition: item.condition || "good",
            });
          });

          const returnsWithItems = dbReturns.map((ret: any) => ({
            id: ret.id,
            returnDate: ret.return_date || ret.created_at,
            originalSaleId: ret.original_sale_id || ret.originalSaleId || "",
            customerId: ret.customer_id,
            customerName: ret.customerName || "",
            totalAmount: ret.total_amount || 0,
            refundAmount: ret.total_refund || 0,
            status: ret.status || "pending",
            reason: ret.return_reason || ret.reason || "",
            processedBy: "", // Optionally fetch user info if available
            items: itemsMap[ret.id] || [],
          }));

          setReturns(returnsWithItems);
          setFilteredReturns(returnsWithItems);
        } catch (e) {
          setReturns([]);
          setFilteredReturns([]);
        }
      } else {
        setReturns([]);
        setFilteredReturns([]);
      }
    };
    fetchReturns();
  }, []);

  useEffect(() => {
    let filtered = returns;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (returnItem) =>
          returnItem.customerName
            .toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          returnItem.originalSaleId
            .toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          returnItem.reason.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(
        (returnItem) => returnItem.status === statusFilter
      );
    }

    // Apply date filter
    if (dateFilter !== "all") {
      const today = new Date();
      const filterDate = new Date();

      switch (dateFilter) {
        case "today":
          filterDate.setHours(0, 0, 0, 0);
          filtered = filtered.filter(
            (returnItem) => new Date(returnItem.returnDate) >= filterDate
          );
          break;
        case "week":
          filterDate.setDate(today.getDate() - 7);
          filtered = filtered.filter(
            (returnItem) => new Date(returnItem.returnDate) >= filterDate
          );
          break;
        case "month":
          filterDate.setMonth(today.getMonth() - 1);
          filtered = filtered.filter(
            (returnItem) => new Date(returnItem.returnDate) >= filterDate
          );
          break;
      }
    }

    setFilteredReturns(filtered);
  }, [returns, searchTerm, statusFilter, dateFilter]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "processed":
        return "bg-blue-100 text-blue-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getConditionColor = (condition: string) => {
    switch (condition) {
      case "good":
        return "bg-green-100 text-green-800";
      case "damaged":
        return "bg-yellow-100 text-yellow-800";
      case "defective":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const totalReturns = returns.length;
  const totalRefunded = returns.reduce(
    (sum, returnItem) => sum + returnItem.refundAmount,
    0
  );
  const pendingReturns = returns.filter(
    (returnItem) => returnItem.status === "pending"
  ).length;

  const handleViewDetails = (returnItem: ReturnedSale) => {
    setSelectedReturn(returnItem);
    setShowDetails(true);
  };

  // Delete a returned sale
  const handleDeleteReturn = async (returnId: number) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this return? This action cannot be undone."
      )
    )
      return;
    if (window.electronAPI && window.electronAPI.query) {
      try {
        // Delete return items first (to satisfy FK constraints), then the return itself
        await window.electronAPI.query(
          "DELETE FROM sales_return_items WHERE return_id = ?",
          [returnId]
        );
        await window.electronAPI.query(
          "DELETE FROM sales_returns WHERE id = ?",
          [returnId]
        );
        // Refresh list
        const dbReturns = await window.electronAPI.query(`
          SELECT sr.*, c.name as customerName, s.invoice_number as originalSaleId
          FROM sales_returns sr
          LEFT JOIN customers c ON sr.customer_id = c.id
          LEFT JOIN sales s ON sr.sale_id = s.id
          ORDER BY sr.return_date DESC, sr.id DESC
        `);

        if (!dbReturns || dbReturns.length === 0) {
          setReturns([]);
          setFilteredReturns([]);
          return;
        }

        const returnIds = dbReturns.map((ret: any) => ret.id).join(",");

        // Batch fetch all items for all returns
        const allItems = await window.electronAPI.query(`
          SELECT sri.*, p.name as productName, p.barcode as sku
          FROM sales_return_items sri
          LEFT JOIN products p ON sri.product_id = p.id
          WHERE sri.return_id IN (${returnIds})
        `);

        const itemsMap: Record<number, any[]> = {};
        (allItems || []).forEach((item: any) => {
          if (!itemsMap[item.return_id]) {
            itemsMap[item.return_id] = [];
          }
          itemsMap[item.return_id].push({
            id: item.id,
            productName: item.productName || "",
            sku: item.sku || "",
            quantityReturned: item.quantity_returned || item.quantity || 0,
            unitPrice: item.unit_price || 0,
            totalPrice: item.total_price || 0,
            reason: item.reason || "",
            condition: item.condition || "good",
          });
        });

        const returnsWithItems = dbReturns.map((ret: any) => ({
          id: ret.id,
          returnDate: ret.return_date || ret.created_at,
          originalSaleId: ret.original_sale_id || ret.originalSaleId || "",
          customerId: ret.customer_id,
          customerName: ret.customerName || "",
          totalAmount: ret.total_amount || 0,
          refundAmount: ret.total_refund || 0,
          status: ret.status || "pending",
          reason: ret.return_reason || ret.reason || "",
          processedBy: "",
          items: itemsMap[ret.id] || [],
        }));

        setReturns(returnsWithItems);
        setFilteredReturns(returnsWithItems);
      } catch (e) {
        // Optionally show error
      }
    }
  };

  // Change status of a returned sale
  const handleChangeStatus = async (
    returnId: number,
    newStatus: "pending" | "processed" | "completed"
  ) => {
    if (window.electronAPI && window.electronAPI.query) {
      try {
        await window.electronAPI.query(
          "UPDATE sales_returns SET status = ? WHERE id = ?",
          [newStatus, returnId]
        );
        // Refresh returns after update
        const dbReturns = await window.electronAPI.query(`
          SELECT sr.*, c.name as customerName, s.invoice_number as originalSaleId
          FROM sales_returns sr
          LEFT JOIN customers c ON sr.customer_id = c.id
          LEFT JOIN sales s ON sr.sale_id = s.id
          ORDER BY sr.return_date DESC, sr.id DESC
        `);

        if (!dbReturns || dbReturns.length === 0) {
          setReturns([]);
          setFilteredReturns([]);
          return;
        }

        const returnIds = dbReturns.map((ret: any) => ret.id).join(",");

        // Batch fetch all items for all returns
        const allItems = await window.electronAPI.query(`
          SELECT sri.*, p.name as productName, p.barcode as sku
          FROM sales_return_items sri
          LEFT JOIN products p ON sri.product_id = p.id
          WHERE sri.return_id IN (${returnIds})
        `);

        const itemsMap: Record<number, any[]> = {};
        (allItems || []).forEach((item: any) => {
          if (!itemsMap[item.return_id]) {
            itemsMap[item.return_id] = [];
          }
          itemsMap[item.return_id].push({
            id: item.id,
            productName: item.productName || "",
            sku: item.sku || "",
            quantityReturned: item.quantity_returned || item.quantity || 0,
            unitPrice: item.unit_price || 0,
            totalPrice: item.total_price || 0,
            reason: item.reason || "",
            condition: item.condition || "good",
          });
        });

        const returnsWithItems = dbReturns.map((ret: any) => ({
          id: ret.id,
          returnDate: ret.return_date || ret.created_at,
          originalSaleId: ret.original_sale_id || ret.originalSaleId || "",
          customerId: ret.customer_id,
          customerName: ret.customerName || "",
          totalAmount: ret.total_amount || 0,
          refundAmount: ret.total_refund || 0,
          status: ret.status || "pending",
          reason: ret.return_reason || ret.reason || "",
          processedBy: "",
          items: itemsMap[ret.id] || [],
        }));

        setReturns(returnsWithItems);
        setFilteredReturns(returnsWithItems);
      } catch (e) {
        // Optionally show error
      }
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Returned Sales
        </h1>
        <p className="text-gray-600">Manage and track all sales returns</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <Package className="h-8 w-8 text-blue-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Returns</p>
              <p className="text-2xl font-bold text-gray-900">{totalReturns}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <DollarSign className="h-8 w-8 text-green-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Total Refunded
              </p>
              <p className="text-2xl font-bold text-gray-900">
                ${totalRefunded.toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <FileText className="h-8 w-8 text-yellow-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Pending Returns
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {pendingReturns}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search by customer, invoice, or reason..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="flex gap-4">
            <select
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="processed">Processed</option>
              <option value="completed">Completed</option>
            </select>

            <select
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
            </select>
          </div>
        </div>
      </div>

      {/* Returns Table */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          {/* Make the table vertically scrollable with a max height */}
          <div className="overflow-y-auto max-h-[400px]">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Return Details
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Reason
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredReturns.map((returnItem) => (
                  <tr key={returnItem.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        Return #{returnItem.id}
                      </div>
                      <div className="text-sm text-gray-500">
                        Original: {returnItem.originalSaleId}
                      </div>
                      <div className="text-sm text-gray-500">
                        {new Date(returnItem.returnDate).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <User className="h-4 w-4 text-gray-400 mr-2" />
                        <div className="text-sm font-medium text-gray-900">
                          {returnItem.customerName}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {`Original: KSH${returnItem.totalAmount.toFixed(2)}`}
                      </div>
                      <div className="text-sm font-medium text-green-600">
                        {`Refunded: KSH${returnItem.refundAmount.toFixed(2)}`}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                          returnItem.status
                        )} mr-2`}
                      >
                        {returnItem.status.charAt(0).toUpperCase() +
                          returnItem.status.slice(1)}
                      </span>
                      <select
                        className="ml-2 border rounded px-1 py-0.5 text-xs"
                        value={returnItem.status}
                        onChange={(e) =>
                          handleChangeStatus(
                            returnItem.id,
                            e.target.value as
                              | "pending"
                              | "processed"
                              | "completed"
                          )
                        }
                      >
                        <option value="pending">Pending</option>
                        <option value="processed">Processed</option>
                        <option value="completed">Completed</option>
                      </select>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 max-w-xs truncate">
                        {returnItem.reason}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium flex gap-2">
                      <button
                        onClick={() => handleViewDetails(returnItem)}
                        className="text-blue-600 hover:text-blue-900 flex items-center"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View Details
                      </button>
                      <button
                        onClick={() => handleDeleteReturn(returnItem.id)}
                        className="text-red-600 hover:text-red-900 flex items-center"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {filteredReturns.length === 0 && (
          <div className="text-center py-12">
            <Package className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">
              No returns found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              No sales returns match your current filters.
            </p>
          </div>
        )}
      </div>

      {/* Return Details Modal */}
      {showDetails && selectedReturn && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                Return Details - #{selectedReturn.id}
              </h3>
              <button
                onClick={() => setShowDetails(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <span className="sr-only">Close</span>×
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">
                  Return Information
                </h4>
                <div className="space-y-2 text-sm">
                  <p>
                    <span className="font-medium">Return Date:</span>{" "}
                    {new Date(selectedReturn.returnDate).toLocaleDateString()}
                  </p>
                  <p>
                    <span className="font-medium">Original Sale:</span>{" "}
                    {selectedReturn.originalSaleId}
                  </p>
                  <p>
                    <span className="font-medium">Customer:</span>{" "}
                    {selectedReturn.customerName}
                  </p>
                  <p>
                    <span className="font-medium">Status:</span>
                    <span
                      className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                        selectedReturn.status
                      )}`}
                    >
                      {selectedReturn.status.charAt(0).toUpperCase() +
                        selectedReturn.status.slice(1)}
                    </span>
                  </p>
                  <p>
                    <span className="font-medium">Reason:</span>{" "}
                    {selectedReturn.reason}
                  </p>
                  {selectedReturn.processedBy && (
                    <p>
                      <span className="font-medium">Processed By:</span>{" "}
                      {selectedReturn.processedBy}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-2">
                  Financial Summary
                </h4>
                <div className="space-y-2 text-sm">
                  <p>
                    <span className="font-medium">Original Amount:</span>{" "}
                    {`KSH${selectedReturn.totalAmount.toFixed(2)}`}
                  </p>
                  <p>
                    <span className="font-medium">Refund Amount:</span>{" "}
                    {`KSH${selectedReturn.refundAmount.toFixed(2)}`}
                  </p>
                  <p>
                    <span className="font-medium">Difference:</span>{" "}
                    {`KSH${(
                      selectedReturn.totalAmount - selectedReturn.refundAmount
                    ).toFixed(2)}`}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-medium text-gray-900 mb-4">Returned Items</h4>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Product
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Quantity
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Unit Price
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Total
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Condition
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Reason
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {selectedReturn.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-2">
                          <div className="text-sm font-medium text-gray-900">
                            {item.productName}
                          </div>
                          <div className="text-sm text-gray-500">
                            {item.sku}
                          </div>
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          {item.quantityReturned}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          {`KSH${item.unitPrice.toFixed(2)}`}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          {`KSH${item.totalPrice.toFixed(2)}`}
                        </td>
                        <td className="px-4 py-2">
                          <span
                            className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getConditionColor(
                              item.condition
                            )}`}
                          >
                            {item.condition.charAt(0).toUpperCase() +
                              item.condition.slice(1)}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          {item.reason}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowDetails(false)}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReturnedSalesList;
