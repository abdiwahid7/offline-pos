import React, { useState, useEffect } from "react";
import { Package, ArrowLeft, TrendingUp, BarChart3 } from "lucide-react";
import { Link } from "react-router-dom";

interface ProductValue {
  id: number;
  sku?: string;
  barcode: string;
  name: string;
  buying_price: number;
  selling_price: number;
  stock_quantity: number;
  unit_of_measure: string;
  category_name: string;
  cost_value: number;
  retail_value: number;
  potential_profit: number;
}

const ItemsValue: React.FC = () => {
  const [products, setProducts] = useState<ProductValue[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sortBy, setSortBy] = useState("retail_value");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  useEffect(() => {
    loadProductValues();
  }, []);

  const loadProductValues = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(`
          SELECT p.*, c.name as category_name,
                 (p.buying_price * p.stock_quantity) as cost_value,
                 (p.selling_price * p.stock_quantity) as retail_value,
                 ((p.selling_price - p.buying_price) * p.stock_quantity) as potential_profit
          FROM products p
          LEFT JOIN categories c ON p.category_id = c.id
          WHERE p.stock_quantity > 0
          ORDER BY retail_value DESC
        `);
        setProducts(result || []);
      }
    } catch (error) {
      console.error("Error loading product values:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const sortedProducts = [...products].sort((a, b) => {
    let aValue = a[sortBy as keyof ProductValue];
    let bValue = b[sortBy as keyof ProductValue];

    if (typeof aValue === "string") aValue = aValue.toLowerCase();
    if (typeof bValue === "string") bValue = bValue.toLowerCase();

    if (sortOrder === "asc") {
      return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
    } else {
      return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
    }
  });

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
  };

  const totalCostValue = products.reduce((sum, p) => sum + p.cost_value, 0);
  const totalRetailValue = products.reduce((sum, p) => sum + p.retail_value, 0);
  const totalPotentialProfit = products.reduce(
    (sum, p) => sum + p.potential_profit,
    0
  );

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
            <h1 className="text-3xl font-bold text-gray-900">
              List all Items and Their Value
            </h1>
            <p className="text-gray-600 mt-1">
              Complete inventory valuation report
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-blue-100 p-3 rounded-full">
              <Package className="text-blue-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Items</p>
              <p className="text-2xl font-bold text-gray-900">
                {products.length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-red-100 p-3 rounded-full">
              <span className="text-red-600 font-bold text-xl">KSH</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Total Cost Value
              </p>
              <p className="text-2xl font-bold text-gray-900">
                KSH {totalCostValue.toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-green-100 p-3 rounded-full">
              <TrendingUp className="text-green-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Total Retail Value
              </p>
              <p className="text-2xl font-bold text-gray-900">
                KSH {totalRetailValue.toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-purple-100 p-3 rounded-full">
              <BarChart3 className="text-purple-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Potential Profit
              </p>
              <p className="text-2xl font-bold text-gray-900">
                KSH {totalPotentialProfit.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-600 mt-2">Loading inventory values...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="p-8 text-center">
            <Package className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-500">No products with stock found</p>
          </div>
        ) : (
          <>
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center">
                <span className="text-green-600 mr-2 font-bold text-lg">
                  KSH
                </span>
                <h2 className="text-xl font-semibold text-gray-900">
                  Inventory Valuation Report
                </h2>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      SKU
                    </th>
                    <th
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort("name")}
                    >
                      Product{" "}
                      {sortBy === "name" && (sortOrder === "asc" ? "↑" : "↓")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort("stock_quantity")}
                    >
                      Stock Qty{" "}
                      {sortBy === "stock_quantity" &&
                        (sortOrder === "asc" ? "↑" : "↓")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Unit Prices
                    </th>
                    <th
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort("cost_value")}
                    >
                      Cost Value{" "}
                      {sortBy === "cost_value" &&
                        (sortOrder === "asc" ? "↑" : "↓")}
                    </th>
                    <th
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort("retail_value")}
                    >
                      Retail Value{" "}
                      {sortBy === "retail_value" &&
                        (sortOrder === "asc" ? "↑" : "↓")}
                    </th>
                    <th
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort("potential_profit")}
                    >
                      Potential Profit{" "}
                      {sortBy === "potential_profit" &&
                        (sortOrder === "asc" ? "↑" : "↓")}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {sortedProducts.map((product) => (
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
                        <div className="text-sm">
                          <div className="text-red-600">
                            Cost: KSH {product.buying_price.toFixed(2)}
                          </div>
                          <div className="text-green-600">
                            Retail: KSH {product.selling_price.toFixed(2)}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-red-600">
                          KSH {product.cost_value.toFixed(2)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-green-600">
                          KSH {product.retail_value.toFixed(2)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-purple-600">
                          KSH {product.potential_profit.toFixed(2)}
                        </div>
                        <div className="text-xs text-gray-500">
                          {product.buying_price > 0
                            ? (
                                ((product.selling_price -
                                  product.buying_price) /
                                  product.buying_price) *
                                100
                              ).toFixed(1) + "%"
                            : "N/A"}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-6 border-t border-gray-200 bg-gray-50">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
                <div className="bg-white p-4 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">
                    {products.length}
                  </div>
                  <div className="text-sm text-gray-600">Products in Stock</div>
                </div>
                <div className="bg-white p-4 rounded-lg">
                  <div className="text-2xl font-bold text-red-600">
                    KSH {totalCostValue.toFixed(2)}
                  </div>
                  <div className="text-sm text-gray-600">Total Investment</div>
                </div>
                <div className="bg-white p-4 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    KSH {totalRetailValue.toFixed(2)}
                  </div>
                  <div className="text-sm text-gray-600">
                    Total Retail Value
                  </div>
                </div>
                <div className="bg-white p-4 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">
                    KSH {totalPotentialProfit.toFixed(2)}
                  </div>
                  <div className="text-sm text-gray-600">Potential Profit</div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ItemsValue;
