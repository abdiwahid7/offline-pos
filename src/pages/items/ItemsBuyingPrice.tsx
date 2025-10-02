import React, { useState, useEffect } from "react";
import { Package, ArrowLeft, TrendingDown } from "lucide-react";
import { Link } from "react-router-dom";

interface Product {
  id: number;
  sku?: string;
  barcode: string;
  name: string;
  buying_price: number;
  selling_price: number;
  stock_quantity: number;
  unit_of_measure: string;
  category_name: string;
  profit_margin: number;
}

const ItemsBuyingPrice: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      if (window.electronAPI) {
        const productList = await window.electronAPI.query(`
          SELECT p.*, c.name as category_name,
                 CASE 
                   WHEN p.buying_price > 0 
                   THEN ((p.selling_price - p.buying_price) / p.buying_price) * 100 
                   ELSE 0 
                 END as profit_margin
          FROM products p
          LEFT JOIN categories c ON p.category_id = c.id
          ORDER BY p.name
        `);
        setProducts(productList);
      }
    } catch (error) {
      console.error("Error loading products:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const sortedProducts = [...products].sort((a, b) => {
    let aValue = a[sortBy as keyof Product];
    let bValue = b[sortBy as keyof Product];

    if (typeof aValue === "string") aValue = aValue.toLowerCase();
    if (typeof bValue === "string") bValue = bValue.toLowerCase();

    if (aValue === undefined && bValue === undefined) return 0;
    if (aValue === undefined) return 1;
    if (bValue === undefined) return -1;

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
      setSortOrder("asc");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "F4") {
      e.preventDefault();
      // Focus handled by useEffect
    }
  };

  useEffect(() => {
    const listener = (e: KeyboardEvent) =>
      handleKeyPress(e as unknown as React.KeyboardEvent);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);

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
              Items List With Buying Price
            </h1>
            <p className="text-gray-600 mt-1">
              View all products with cost analysis (F4)
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-600 mt-2">Loading products...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="p-8 text-center">
            <Package className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-500 mb-4">No products found</p>
            <Link
              to="/items/new"
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center"
            >
              Add First Product
            </Link>
          </div>
        ) : (
          <>
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <TrendingDown className="text-blue-600 mr-2" size={24} />
                  <h2 className="text-xl font-semibold text-gray-900">
                    Cost Analysis Report
                  </h2>
                </div>
                <div className="text-sm text-gray-600">
                  Total Products: {products.length}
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
                      onClick={() => handleSort("buying_price")}
                    >
                      Buying Price{" "}
                      {sortBy === "buying_price" &&
                        (sortOrder === "asc" ? "↑" : "↓")}
                    </th>
                    <th
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort("selling_price")}
                    >
                      Selling Price{" "}
                      {sortBy === "selling_price" &&
                        (sortOrder === "asc" ? "↑" : "↓")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Profit Margin
                    </th>
                    <th
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort("stock_quantity")}
                    >
                      Stock{" "}
                      {sortBy === "stock_quantity" &&
                        (sortOrder === "asc" ? "↑" : "↓")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Value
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
                        <div className="flex items-center text-sm font-medium text-red-600">
                          <span className="mr-1">KSH</span>
                          {product.buying_price.toFixed(2)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center text-sm font-medium text-green-600">
                          <span className="mr-1">KSH</span>
                          {product.selling_price.toFixed(2)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            product.profit_margin > 50
                              ? "bg-green-100 text-green-800"
                              : product.profit_margin > 20
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {product.profit_margin.toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {product.stock_quantity} {product.unit_of_measure}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          KSH
                          {(
                            product.stock_quantity * product.buying_price
                          ).toFixed(2)}
                        </div>
                        <div className="text-xs text-gray-500">
                          Retail: KSH
                          {(
                            product.stock_quantity * product.selling_price
                          ).toFixed(2)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-6 border-t border-gray-200 bg-gray-50">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">
                    KSH
                    {products
                      .reduce(
                        (sum, p) => sum + p.stock_quantity * p.buying_price,
                        0
                      )
                      .toFixed(2)}
                  </div>
                  <div className="text-gray-600">Total Cost Value</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">
                    KSH
                    {products
                      .reduce(
                        (sum, p) => sum + p.stock_quantity * p.selling_price,
                        0
                      )
                      .toFixed(2)}
                  </div>
                  <div className="text-gray-600">Total Retail Value</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    KSH
                    {products
                      .reduce(
                        (sum, p) =>
                          sum +
                          p.stock_quantity * (p.selling_price - p.buying_price),
                        0
                      )
                      .toFixed(2)}
                  </div>
                  <div className="text-gray-600">Potential Profit</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {products.reduce((sum, p) => sum + p.stock_quantity, 0)}
                  </div>
                  <div className="text-gray-600">Total Items</div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ItemsBuyingPrice;
