import React, { useState, useEffect } from "react";
import {
  BookOpen,
  Package,
  ArrowLeft,
  Calendar,
  Filter,
  Search,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { Link } from "react-router-dom";

interface StockMovement {
  id: number;
  product_id: number;
  product_name: string;
  movement_type: string;
  quantity: number;
  reference_type: string;
  reference_id: number;
  notes: string;
  created_at: string;
  barcode: string;
  unit_of_measure: string;
}

const ItemJournal: React.FC = () => {
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [movementType, setMovementType] = useState("all");
  const [dateRange, setDateRange] = useState("7days");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStockMovements();
  }, [movementType, dateRange]);

  const loadStockMovements = async () => {
    setIsLoading(true);
    try {
      if (window.electronAPI) {
        let whereClause = "";
        const params: any[] = [];

        if (movementType !== "all") {
          whereClause += " AND sm.movement_type = ?";
          params.push(movementType);
        }

        if (dateRange !== "all") {
          const days =
            dateRange === "7days" ? 7 : dateRange === "30days" ? 30 : 90;
          whereClause += ` AND sm.created_at >= date('now', '-${days} days')`;
        }

        const result = await window.electronAPI.query(
          `
          SELECT sm.*, p.name as product_name, p.barcode, p.unit_of_measure
          FROM stock_movements sm
          JOIN products p ON sm.product_id = p.id
          WHERE 1=1 ${whereClause}
          ORDER BY sm.created_at DESC
          LIMIT 1000
        `,
          params
        );

        setMovements(result || []);
      }
    } catch (error) {
      console.error("Error loading stock movements:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredMovements = movements.filter(
    (movement) =>
      (movement.product_name?.toLowerCase() || "").includes(
        searchTerm.toLowerCase()
      ) ||
      (movement.barcode || "").includes(searchTerm) ||
      (movement.notes?.toLowerCase() || "").includes(searchTerm.toLowerCase())
  );

  const getMovementIcon = (type: string) => {
    switch (type) {
      case "in":
        return <TrendingUp className="text-green-600" size={16} />;
      case "out":
        return <TrendingDown className="text-red-600" size={16} />;
      default:
        return <Package className="text-blue-600" size={16} />;
    }
  };

  const getMovementColor = (type: string) => {
    switch (type) {
      case "in":
        return "text-green-600 bg-green-50 border-green-200";
      case "out":
        return "text-red-600 bg-red-50 border-red-200";
      default:
        return "text-blue-600 bg-blue-50 border-blue-200";
    }
  };

  const getReferenceTypeLabel = (type: string) => {
    switch (type) {
      case "sale":
        return "Sale";
      case "purchase":
        return "Purchase";
      case "adjustment":
        return "Adjustment";
      case "transformation":
        return "Transformation";
      case "return":
        return "Return";
      default:
        return type;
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
            <h1 className="text-3xl font-bold text-gray-900">Item Journal</h1>
            <p className="text-gray-600 mt-1">
              Complete history of all stock movements and transactions
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        {/* Filters */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center mb-4">
            <BookOpen className="text-blue-600 mr-2" size={24} />
            <h2 className="text-xl font-semibold text-gray-900">
              Stock Movement Journal
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={20}
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products or notes..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <select
              value={movementType}
              onChange={(e) => setMovementType(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Movements</option>
              <option value="in">Stock In</option>
              <option value="out">Stock Out</option>
            </select>

            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="7days">Last 7 Days</option>
              <option value="30days">Last 30 Days</option>
              <option value="90days">Last 90 Days</option>
              <option value="all">All Time</option>
            </select>

            <button
              onClick={loadStockMovements}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
            >
              <Filter className="mr-2" size={20} />
              Refresh
            </button>
          </div>
        </div>

        {/* Journal Entries */}
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-600 mt-2">Loading journal entries...</p>
          </div>
        ) : filteredMovements.length === 0 ? (
          <div className="p-8 text-center">
            <BookOpen className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-500">No stock movements found</p>
            <p className="text-sm text-gray-400">
              Stock movements will appear here as they occur
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date & Time
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Movement
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Quantity
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Reference
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Notes
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredMovements.map((movement) => (
                    <tr key={movement.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {new Date(movement.created_at).toLocaleDateString()}
                        </div>
                        <div className="text-sm text-gray-500">
                          {new Date(movement.created_at).toLocaleTimeString()}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Package className="text-blue-600 mr-3" size={20} />
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {movement.product_name}
                            </div>
                            <div className="text-sm text-gray-500">
                              {movement.barcode}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {getMovementIcon(movement.movement_type)}
                          <span
                            className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full border ${getMovementColor(
                              movement.movement_type
                            )}`}
                          >
                            {movement.movement_type.toUpperCase()}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div
                          className={`text-sm font-medium ${
                            movement.movement_type === "in"
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        >
                          {movement.movement_type === "in" ? "+" : "-"}
                          {movement.quantity} {movement.unit_of_measure}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {getReferenceTypeLabel(movement.reference_type)}
                        </div>
                        {movement.reference_id && (
                          <div className="text-sm text-gray-500">
                            #{movement.reference_id}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900 max-w-xs truncate">
                          {movement.notes || "No notes"}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Summary */}
            <div className="p-6 border-t border-gray-200 bg-gray-50">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
                <div className="bg-white p-4 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">
                    {filteredMovements.length}
                  </div>
                  <div className="text-sm text-gray-600">Total Movements</div>
                </div>
                <div className="bg-white p-4 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {
                      filteredMovements.filter((m) => m.movement_type === "in")
                        .length
                    }
                  </div>
                  <div className="text-sm text-gray-600">Stock In</div>
                </div>
                <div className="bg-white p-4 rounded-lg">
                  <div className="text-2xl font-bold text-red-600">
                    {
                      filteredMovements.filter((m) => m.movement_type === "out")
                        .length
                    }
                  </div>
                  <div className="text-sm text-gray-600">Stock Out</div>
                </div>
                <div className="bg-white p-4 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {new Set(filteredMovements.map((m) => m.product_id)).size}
                  </div>
                  <div className="text-sm text-gray-600">Unique Products</div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ItemJournal;
