import React, { useState, useEffect } from "react";
import { AlertTriangle, Package, ArrowLeft, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";

interface LowStockProduct {
  id: number;
  sku?: string;
  barcode: string;
  name: string;
  stock_quantity: number;
  min_stock_level: number;
  unit_of_measure: string;
  category_name: string;
  selling_price: number;
  shortage: number;
}

const ItemsLowStock: React.FC = () => {
  const [products, setProducts] = useState<LowStockProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadLowStockProducts();
  }, []);

  const loadLowStockProducts = async () => {
    setIsLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(`
          SELECT p.*, c.name as category_name,
                 (p.min_stock_level - p.stock_quantity) as shortage
          FROM products p
          LEFT JOIN categories c ON p.category_id = c.id
          WHERE p.stock_quantity <= p.min_stock_level
          ORDER BY shortage DESC, p.name
        `);
        setProducts(result);
      }
    } catch (error) {
      console.error("Error loading low stock products:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStockStatus = (current: number, min: number) => {
    if (current === 0)
      return {
        status: "Out of Stock",
        color: "bg-red-100 text-red-800 border-red-200",
      };
    if (current <= min * 0.5)
      return {
        status: "Critical",
        color: "bg-red-100 text-red-800 border-red-200",
      };
    return {
      status: "Low Stock",
      color: "bg-yellow-100 text-yellow-800 border-yellow-200",
    };
  };

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <Link
              to="/"
              className="mr-4 p-2 hover:bg-gray-200 rounded-lg transition-colors"
            >
              <ArrowLeft size={20} />
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Items with Low Stock
              </h1>
              <p className="text-gray-600 mt-1">
                Products that need restocking
              </p>
            </div>
          </div>
          <button
            onClick={loadLowStockProducts}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
          >
            <RefreshCw className="mr-2" size={20} />
            Refresh
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-600 mt-2">Loading low stock items...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="p-8 text-center">
            <Package className="mx-auto text-green-400 mb-4" size={48} />
            <p className="text-green-600 text-lg font-semibold mb-2">
              All items are well stocked!
            </p>
            <p className="text-gray-500">
              No products are currently below minimum stock levels.
            </p>
          </div>
        ) : (
          <>
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <AlertTriangle className="text-red-500 mr-2" size={24} />
                  <h2 className="text-xl font-semibold text-gray-900">
                    Low Stock Alert
                  </h2>
                </div>
                <div className="text-sm text-red-600 font-medium">
                  {products.length} items need attention
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      SKU
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Current Stock
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Min Level
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Shortage
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {products.map((product) => {
                    const stockStatus = getStockStatus(
                      product.stock_quantity,
                      product.min_stock_level
                    );
                    return (
                      <tr key={product.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-xs text-gray-700 font-mono">
                            {product.sku || "-"}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <Package className="text-blue-600 mr-3" size={20} />
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {product.name}
                              </div>
                              <div className="text-xs text-gray-500">
                                Barcode: {product.barcode}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-gray-900">
                            {product.category_name || "Uncategorized"}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {product.stock_quantity} {product.unit_of_measure}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {product.min_stock_level} {product.unit_of_measure}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-red-600">
                            {product.shortage > 0 ? product.shortage : 0}{" "}
                            {product.unit_of_measure}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full border ${stockStatus.color}`}
                          >
                            {stockStatus.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-6 border-t border-gray-200 bg-red-50">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600">
                    {products.filter((p) => p.stock_quantity === 0).length}
                  </div>
                  <div className="text-gray-600">Out of Stock</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-600">
                    {
                      products.filter(
                        (p) =>
                          p.stock_quantity > 0 &&
                          p.stock_quantity <= p.min_stock_level
                      ).length
                    }
                  </div>
                  <div className="text-gray-600">Low Stock</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">
                    KSH
                    {products
                      .reduce(
                        (sum, p) =>
                          sum + Math.max(0, p.shortage) * p.selling_price,
                        0
                      )
                      .toFixed(2)}
                  </div>
                  <div className="text-gray-600">Estimated Reorder Value</div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ItemsLowStock;
