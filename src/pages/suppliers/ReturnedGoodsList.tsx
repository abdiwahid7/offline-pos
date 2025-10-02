import React, { useState, useEffect } from "react";
import {
  Search,
  Package,
  Calendar,
  // DollarSign,
  FileText,
  User,
  Phone,
} from "lucide-react";

interface ReturnedGoods {
  id: number;
  reference: string;
  supplier_name: string;
  supplier_phone: string;
  return_date: string;
  total_cost: number;
  items_count: number;
  reason: string;
  status: "pending" | "processed" | "completed";
}

interface ReturnItem {
  id: number;
  product_name: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  reason: string;
}

const ReturnedGoodsList: React.FC = () => {
  // Mark return as completed
  const markAsCompleted = async () => {
    if (!selectedReturn) return;
    try {
      if (window.electronAPI) {
        await window.electronAPI.query(
          "UPDATE goods_returns SET status = ? WHERE id = ?",
          ["completed", selectedReturn.id]
        );
        // Reload returns and details
        await loadReturns();
        // Find the updated return and select it again
        const updated = returns.find((r) => r.id === selectedReturn.id);
        if (updated) setSelectedReturn({ ...updated, status: "completed" });
      }
    } catch (error) {
      console.error("Error marking as completed:", error);
    }
  };
  const [returns, setReturns] = useState<ReturnedGoods[]>([]);
  const [selectedReturn, setSelectedReturn] = useState<ReturnedGoods | null>(
    null
  );
  const [returnItems, setReturnItems] = useState<ReturnItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReturns();
  }, []);

  const loadReturns = async () => {
    try {
      setLoading(true);
      if (window.electronAPI) {
        // Fetch all returns with supplier info and item count
        const sql = `
          SELECT r.*, s.name as supplier_name, s.phone as supplier_phone,
            (SELECT COUNT(*) FROM goods_return_items gri WHERE gri.return_id = r.id) as items_count
          FROM goods_returns r
          LEFT JOIN suppliers s ON r.supplier_id = s.id
          ORDER BY r.return_date DESC, r.id DESC
        `;
        const result = await window.electronAPI.query(sql);
        const mapped = result.map((r: any) => ({
          id: r.id,
          reference: r.reference_number || r.reference || "",
          supplier_name: r.supplier_name || "",
          supplier_phone: r.supplier_phone || "",
          return_date: r.return_date || "",
          total_cost: r.total_amount || r.total_cost || r.total || 0,
          items_count: r.items_count || 0,
          reason: r.reason || r.notes || "",
          status: r.status || "pending",
        }));
        setReturns(mapped);
      }
    } catch (error) {
      console.error("Error loading returns:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadReturnItems = async (returnId: number) => {
    try {
      if (window.electronAPI) {
        const sql = `
          SELECT gri.*, p.name as product_name
          FROM goods_return_items gri
          LEFT JOIN products p ON gri.product_id = p.id
          WHERE gri.return_id = ?
        `;
        const result = await window.electronAPI.query(sql, [returnId]);
        const mapped = result.map((item: any) => ({
          id: item.id,
          product_name: item.product_name || "",
          quantity: item.quantity_returned || item.quantity || 0,
          unit_cost: item.unit_cost || 0,
          total_cost: item.total_cost || 0,
          reason: item.reason || "",
        }));
        setReturnItems(mapped);
      }
    } catch (error) {
      console.error("Error loading return items:", error);
    }
  };

  const handleReturnSelect = (returnRecord: ReturnedGoods) => {
    setSelectedReturn(returnRecord);
    loadReturnItems(returnRecord.id);
  };

  const filteredReturns = returns.filter(
    (returnRecord) =>
      returnRecord.reference.toLowerCase().includes(searchTerm.toLowerCase()) ||
      returnRecord.supplier_name
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      returnRecord.reason.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Returned Goods List
        </h1>
        <p className="text-gray-600">
          View and manage goods returned to suppliers
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Returns List */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 max-h-[70vh] overflow-y-auto">
          <div className="p-4 border-b border-gray-200">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search by reference, supplier, or reason..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="max-h-[70vh] overflow-y-auto">
            {filteredReturns.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <Package className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>No returned goods found</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {filteredReturns.map((returnRecord) => (
                  <div
                    key={returnRecord.id}
                    onClick={() => handleReturnSelect(returnRecord)}
                    className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${
                      selectedReturn?.id === returnRecord.id
                        ? "bg-blue-50 border-r-4 border-blue-500"
                        : ""
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-semibold text-gray-900">
                          {returnRecord.reference}
                        </h3>
                        <p className="text-sm text-gray-600 flex items-center mt-1">
                          <User className="w-4 h-4 mr-1" />
                          {returnRecord.supplier_name}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                          returnRecord.status
                        )}`}
                      >
                        {returnRecord.status}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-sm text-gray-500">
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-1" />
                        {new Date(
                          returnRecord.return_date
                        ).toLocaleDateString()}
                      </div>
                      <div className="flex items-center">
                        <span className="w-4 h-4 mr-1 font-bold text-green-700">
                          KSH
                        </span>
                        {returnRecord.total_cost.toFixed(2)}
                      </div>
                    </div>

                    <div className="mt-2 text-sm">
                      <span className="text-gray-600">
                        {returnRecord.items_count} items
                      </span>
                      <span className="mx-2">•</span>
                      <span className="text-gray-600">
                        {returnRecord.reason}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Return Details */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 max-h-[70vh] min-h-0 flex flex-col">
          {selectedReturn ? (
            <div className="flex-1 min-h-0 overflow-y-auto">
              <div className="p-4 border-b border-gray-200 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                      Return Details
                    </h2>
                    <p className="text-sm text-gray-600">
                      Reference: {selectedReturn.reference}
                    </p>
                  </div>
                  {selectedReturn.status !== "completed" && (
                    <button
                      onClick={markAsCompleted}
                      className="ml-4 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition"
                    >
                      Mark as Completed
                    </button>
                  )}
                </div>
              </div>

              <div className="p-4 space-y-4">
                {/* Supplier Info */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-medium text-gray-900 mb-2">
                    Supplier Information
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center">
                      <User className="w-4 h-4 mr-2 text-gray-400" />
                      <span>{selectedReturn.supplier_name}</span>
                    </div>
                    <div className="flex items-center">
                      <Phone className="w-4 h-4 mr-2 text-gray-400" />
                      <span>{selectedReturn.supplier_phone}</span>
                    </div>
                  </div>
                </div>

                {/* Return Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Return Date
                    </label>
                    <p className="text-sm text-gray-900">
                      {new Date(
                        selectedReturn.return_date
                      ).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Status
                    </label>
                    <span
                      className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                        selectedReturn.status
                      )}`}
                    >
                      {selectedReturn.status}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Return Reason
                  </label>
                  <p className="text-sm text-gray-900">
                    {selectedReturn.reason}
                  </p>
                </div>

                {/* Items */}
                <div>
                  <h3 className="font-medium text-gray-900 mb-3">
                    Returned Items
                  </h3>
                  <div className="space-y-2">
                    {returnItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">
                            {item.product_name}
                          </p>
                          <p className="text-sm text-gray-600">
                            Qty: {item.quantity} × KSH{" "}
                            {item.unit_cost.toFixed(2)}
                          </p>
                          <p className="text-xs text-gray-500">{item.reason}</p>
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

                {/* Total */}
                <div className="border-t pt-4">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-semibold text-gray-900">
                      Total Return Value:
                    </span>
                    <span className="text-lg font-bold text-red-600">
                      KSH {selectedReturn.total_cost.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-gray-500">
              <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p>Select a return to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReturnedGoodsList;
