import { useState, useEffect } from "react";
import { Package, Calendar, User, Eye, Search, Filter } from "lucide-react";

interface GoodsReceipt {
  id: number;
  reference_number: string;
  supplier_id: number;
  supplier_name: string;
  receipt_date: string;
  total_cost: number;
  notes?: string;
  created_at: string;
  paid?: boolean;
}

interface GoodsReceiptItem {
  id: number;
  product_name: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
}

export default function GoodsReceivedList() {
  const [receipts, setReceipts] = useState<GoodsReceipt[]>([]);
  const [selectedReceipt, setSelectedReceipt] = useState<GoodsReceipt | null>(
    null
  );
  const [receiptItems, setReceiptItems] = useState<GoodsReceiptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("");

  useEffect(() => {
    loadReceipts();
  }, []);

  const loadReceipts = async () => {
    try {
      setLoading(true);
      if (
        typeof window !== "undefined" &&
        window.electronAPI &&
        window.electronAPI.query
      ) {
        // Use the real IPC handler to fetch receipts and their items
        const result = await window.electronAPI.query(
          "SELECT * FROM goods_receipts"
        );
        // For each receipt, check if fully paid (sum of payments for this receipt >= total_cost)
        const mappedReceipts = await Promise.all(
          result.map(
            async (r: {
              id: number;
              receipt_number?: string;
              reference_number?: string;
              supplier_id: number;
              supplier_name?: string;
              date?: string;
              receipt_date?: string;
              total?: number;
              total_cost?: number;
              notes?: string;
              created_at?: string;
            }) => {
              const reference = r.receipt_number || r.reference_number || "";
              let paid = false;
              if (
                typeof window !== "undefined" &&
                window.electronAPI &&
                window.electronAPI.query
              ) {
                // Try to match by receipt_number if it exists, otherwise fallback to supplier_id
                let totalPaid = 0;
                // Match payments by receipt_id for this receipt
                const payments = await window.electronAPI.query(
                  "SELECT SUM(amount) as total_paid FROM supplier_payments WHERE receipt_id = ?",
                  [r.id]
                );
                totalPaid =
                  payments && payments[0] ? payments[0].total_paid || 0 : 0;
                paid = totalPaid >= (r.total || r.total_cost || 0);
              }
              return {
                id: r.id,
                reference_number: reference,
                supplier_id: r.supplier_id,
                supplier_name: r.supplier_name || "",
                receipt_date: r.date || r.receipt_date || "",
                total_cost: r.total || r.total_cost || 0,
                notes: r.notes || "",
                created_at: r.created_at || "",
                paid,
              };
            }
          )
        );
        setReceipts(mappedReceipts);
      }
    } catch (error) {
      console.error("Error loading receipts:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadReceiptItems = async (receiptId: number) => {
    try {
      if (
        typeof window !== "undefined" &&
        window.electronAPI &&
        window.electronAPI.query
      ) {
        // Find the selected receipt's items
        // Try common alternatives for the foreign key column
        let result = [];
        try {
          result = await window.electronAPI.query(
            "SELECT * FROM goods_receipt_items WHERE receipt_id = ?",
            [receiptId]
          );
        } catch (e) {
          try {
            result = await window.electronAPI.query(
              "SELECT * FROM goods_receipt_items WHERE gr_id = ?",
              [receiptId]
            );
          } catch (e2) {
            // fallback: try matching by id (may return more than one row)
            result = await window.electronAPI.query(
              "SELECT * FROM goods_receipt_items WHERE id = ?",
              [receiptId]
            );
          }
        }
        const mappedItems = result.map(
          (item: {
            id: number;
            product_name?: string;
            quantity_received?: number;
            quantity?: number;
            unit_cost?: number;
            total_cost?: number;
          }) => ({
            id: item.id,
            product_name: item.product_name || "",
            quantity: item.quantity_received || item.quantity || 0,
            unit_cost: item.unit_cost || 0,
            total_cost: item.total_cost || 0,
          })
        );
        setReceiptItems(mappedItems);
      }
    } catch (error) {
      console.error("Error loading receipt items:", error);
    }
  };

  const handleViewReceipt = (receipt: GoodsReceipt) => {
    setSelectedReceipt(receipt);
    loadReceiptItems(receipt.id);
  };

  const filteredReceipts = receipts.filter((receipt) => {
    const matchesSearch =
      receipt.reference_number
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      receipt.supplier_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDate =
      !dateFilter || receipt.receipt_date.includes(dateFilter);
    const matchesSupplier =
      !supplierFilter ||
      receipt.supplier_name
        .toLowerCase()
        .includes(supplierFilter.toLowerCase());

    return matchesSearch && matchesDate && matchesSupplier;
  });

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 h-full overflow-y-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Goods Received List
        </h1>
        <p className="text-gray-600">
          View and manage all goods receipts from suppliers
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search by reference or supplier..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Filter by supplier..."
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Receipts List */}
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="p-4 border-b">
            <h2 className="text-lg font-semibold text-gray-900">
              Goods Receipts
            </h2>
            <p className="text-sm text-gray-600">
              {filteredReceipts.length} receipts found
            </p>
          </div>
          <div className="divide-y max-h-[400px] overflow-y-auto">
            {filteredReceipts.length === 0 ? (
              <div className="p-8 text-center">
                <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No goods receipts found</p>
              </div>
            ) : (
              filteredReceipts.map((receipt) => (
                <div
                  key={receipt.id}
                  className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
                    selectedReceipt?.id === receipt.id
                      ? "bg-blue-50 border-r-4 border-blue-500"
                      : ""
                  }`}
                  onClick={() => handleViewReceipt(receipt)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <h3 className="font-medium text-gray-900">
                        {receipt.reference_number}
                      </h3>
                      {receipt.paid !== undefined &&
                        (receipt.paid ? (
                          <span className="flex items-center text-green-700 bg-green-100 px-2 py-0.5 rounded text-xs font-semibold ml-2">
                            <svg
                              className="w-4 h-4 mr-1"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                            Paid
                          </span>
                        ) : (
                          <span className="flex items-center text-red-700 bg-red-100 px-2 py-0.5 rounded text-xs font-semibold ml-2">
                            <svg
                              className="w-4 h-4 mr-1"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                            Not Paid
                          </span>
                        ))}
                    </div>
                    <span className="text-sm text-gray-500">
                      KSH {receipt.total_cost.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center text-sm text-gray-600 mb-1">
                    <User className="w-4 h-4 mr-1" />
                    {receipt.supplier_name}
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <Calendar className="w-4 h-4 mr-1" />
                    {new Date(receipt.receipt_date).toLocaleDateString()}
                  </div>
                  {receipt.notes && (
                    <p className="text-sm text-gray-500 mt-2 truncate">
                      {receipt.notes}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Receipt Details */}
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="p-4 border-b">
            <h2 className="text-lg font-semibold text-gray-900">
              Receipt Details
            </h2>
          </div>
          {selectedReceipt ? (
            <div className="p-4">
              <div className="mb-6">
                <div className="flex items-center space-x-3 mb-2">
                  <h3 className="text-xl font-bold text-gray-900">
                    {selectedReceipt.reference_number}
                  </h3>
                  {selectedReceipt.paid !== undefined &&
                    (selectedReceipt.paid ? (
                      <span className="flex items-center text-green-700 bg-green-100 px-2 py-0.5 rounded text-xs font-semibold ml-2">
                        <svg
                          className="w-4 h-4 mr-1"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                        Paid
                      </span>
                    ) : (
                      <span className="flex items-center text-red-700 bg-red-100 px-2 py-0.5 rounded text-xs font-semibold ml-2">
                        <svg
                          className="w-4 h-4 mr-1"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                        Not Paid
                      </span>
                    ))}
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Supplier:</span>
                    <p className="font-medium">
                      {selectedReceipt.supplier_name}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600">Date:</span>
                    <p className="font-medium">
                      {new Date(
                        selectedReceipt.receipt_date
                      ).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600">Total Cost:</span>
                    <p className="font-medium text-green-600">
                      KSH {selectedReceipt.total_cost.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600">Created:</span>
                    <p className="font-medium">
                      {new Date(
                        selectedReceipt.created_at
                      ).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {selectedReceipt.notes && (
                  <div className="mt-4">
                    <span className="text-gray-600">Notes:</span>
                    <p className="font-medium">{selectedReceipt.notes}</p>
                  </div>
                )}
              </div>

              <div>
                <h4 className="font-semibold text-gray-900 mb-3">
                  Items Received
                </h4>
                <div className="space-y-2">
                  {receiptItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-gray-900">
                          {item.product_name}
                        </p>
                        <p className="text-sm text-gray-600">
                          Qty: {item.quantity} × KSH {item.unit_cost.toFixed(2)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-gray-900">
                          KSH {item.total_cost.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center">
              <Eye className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">Select a receipt to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
