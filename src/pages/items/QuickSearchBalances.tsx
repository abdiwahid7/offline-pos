import React, { useState, useEffect } from "react";
import { Search, Package, Barcode, ArrowLeft, Scale } from "lucide-react";
import { Link } from "react-router-dom";

interface Product {
  id: number;
  sku?: string;
  barcode: string;
  name: string;
  selling_price: number;
  buying_price: number;
  stock_quantity: number;
  unit_of_measure: string;
  category_name: string;
}

const QuickSearchBalances: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    if (searchTerm.trim()) {
      const filtered = products.filter(
        (product) =>
          product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          product.barcode.includes(searchTerm) ||
          (product.sku &&
            product.sku.toLowerCase().includes(searchTerm.toLowerCase()))
      );
      setFilteredProducts(filtered);
    } else {
      setFilteredProducts([]);
    }
  }, [searchTerm, products]);

  const loadProducts = async () => {
    setIsLoading(true);
    try {
      if (window.electronAPI) {
        const productList = await window.electronAPI.query(`
          SELECT p.*, c.name as category_name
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

  const getStockStatus = (current: number, min: number) => {
    if (current === 0)
      return { status: "Out of Stock", color: "bg-red-100 text-red-800" };
    if (current <= min)
      return { status: "Low Stock", color: "bg-yellow-100 text-yellow-800" };
    return { status: "In Stock", color: "bg-green-100 text-green-800" };
  };

  const handleKeyPress = (e: KeyboardEvent) => {
    if (e.key === "F11") {
      e.preventDefault();
      const searchInput = document.getElementById("search-input");
      if (searchInput) searchInput.focus();
    }
  };

  useEffect(() => {
    document.addEventListener("keydown", handleKeyPress as EventListener);
    return () =>
      document.removeEventListener("keydown", handleKeyPress as EventListener);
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
              Quick Search With Balances
            </h1>
            <p className="text-gray-600 mt-1">
              Search products with stock balance information (F11)
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex items-center mb-4">
            <Scale className="text-blue-600 mr-2" size={24} />
            <h2 className="text-xl font-semibold text-gray-900">
              Product Search with Stock Balances
            </h2>
          </div>

          <div className="relative mb-6">
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={20}
            />
            <input
              id="search-input"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by product name or barcode..."
              className="w-full pl-10 pr-4 py-3 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              autoFocus
            />
          </div>

          {isLoading && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-600 mt-2">Loading products...</p>
            </div>
          )}

          {!isLoading && searchTerm && filteredProducts.length === 0 && (
            <div className="text-center py-8">
              <Package className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-500">
                No products found matching "{searchTerm}"
              </p>
            </div>
          )}

          {!isLoading && filteredProducts.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Search Results ({filteredProducts.length} found)
              </h3>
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
                        Prices
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Stock Balance
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredProducts.map((product) => {
                      const stockStatus = getStockStatus(
                        product.stock_quantity,
                        5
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
                              <Package
                                className="text-blue-600 mr-3"
                                size={20}
                              />
                              <div>
                                <div className="text-sm font-medium text-gray-900">
                                  {product.name}
                                </div>
                                <div className="text-xs text-gray-500 flex items-center">
                                  <Barcode size={12} className="mr-1" />
                                  {product.barcode}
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
                            <div className="text-sm">
                              <div className="flex items-center text-green-600 font-semibold">
                                <span className="mr-1">KSH</span>
                                {product.selling_price.toFixed(2)}
                              </div>
                              <div className="text-gray-500 text-xs">
                                Cost: KSH{product.buying_price.toFixed(2)}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm">
                              <div className="font-semibold text-gray-900">
                                {product.stock_quantity}{" "}
                                {product.unit_of_measure}
                              </div>
                              <div className="text-xs text-gray-500">
                                Value: KSH
                                {(
                                  product.stock_quantity * product.selling_price
                                ).toFixed(2)}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${stockStatus.color}`}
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
            </div>
          )}

          {!searchTerm && !isLoading && (
            <div className="text-center py-12">
              <Scale className="mx-auto text-gray-400 mb-4" size={64} />
              <p className="text-gray-500 text-lg">
                Start typing to search products with balances
              </p>
              <p className="text-gray-400 text-sm mt-2">
                Press F11 to focus on search
              </p>
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Balance Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Stock Status:</h4>
              <ul className="space-y-1">
                <li className="flex items-center">
                  <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                  In Stock - Above minimum level
                </li>
                <li className="flex items-center">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
                  Low Stock - At or below minimum
                </li>
                <li className="flex items-center">
                  <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                  Out of Stock - Zero quantity
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">
                Price Information:
              </h4>
              <ul className="space-y-1">
                <li>• Selling Price - Customer price</li>
                <li>• Cost Price - Purchase cost</li>
                <li>• Stock Value - Quantity × Selling Price</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">
                Keyboard Shortcuts:
              </h4>
              <ul className="space-y-1">
                <li>• F11 - Focus search field</li>
                <li>• Enter - Select first result</li>
                <li>• Esc - Clear search</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuickSearchBalances;
