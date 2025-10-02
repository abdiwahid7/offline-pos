import React, { useState, useEffect } from "react";
import { Search, Package, Barcode, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

interface Product {
  id: number;
  sku?: string;
  barcode: string;
  name: string;
  selling_price: number;
  stock_quantity: number;
  unit_of_measure: string;
}

const QuickSearch: React.FC = () => {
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
        const productList = await window.electronAPI.query(
          "SELECT * FROM products ORDER BY name"
        );
        setProducts(productList);
      } else {
        // Mock data for development
        setProducts([
          {
            id: 1,
            barcode: "1234567890123",
            name: "Smartphone",
            selling_price: 299.99,
            stock_quantity: 15,
            unit_of_measure: "pcs",
          },
          {
            id: 2,
            barcode: "2345678901234",
            name: "Laptop",
            selling_price: 1199.99,
            stock_quantity: 8,
            unit_of_measure: "pcs",
          },
          {
            id: 3,
            barcode: "3456789012345",
            name: "Coffee Beans",
            selling_price: 15.99,
            stock_quantity: 50,
            unit_of_measure: "kg",
          },
        ]);
      }
    } catch (error) {
      console.error("Error loading products:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "F3") {
      e.preventDefault();
      // Focus on search input
      const searchInput = document.getElementById("search-input");
      if (searchInput) searchInput.focus();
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
            <h1 className="text-3xl font-bold text-gray-900">Quick Search</h1>
            <p className="text-gray-600 mt-1">
              Search products by name or barcode (F3)
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex items-center mb-4">
            <Search className="text-blue-600 mr-2" size={24} />
            <h2 className="text-xl font-semibold text-gray-900">
              Product Search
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
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="bg-blue-100 p-2 rounded-lg mr-4">
                        <Package className="text-blue-600" size={20} />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">
                          {product.name}
                        </h4>
                        <div className="flex items-center text-xs text-gray-500 mt-1">
                          <span className="mr-3 font-mono">
                            SKU: {product.sku || "-"}
                          </span>
                          <Barcode size={14} className="mr-1" />
                          <span className="mr-4">{product.barcode}</span>
                          <span className="bg-gray-100 px-2 py-1 rounded text-xs">
                            {product.stock_quantity} {product.unit_of_measure}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center text-lg font-bold text-green-600">
                        <span className="mr-1">KSH</span>
                        {product.selling_price.toFixed(2)}
                      </div>
                      <p className="text-sm text-gray-500">Selling Price</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!searchTerm && !isLoading && (
            <div className="text-center py-12">
              <Search className="mx-auto text-gray-400 mb-4" size={64} />
              <p className="text-gray-500 text-lg">
                Start typing to search products
              </p>
              <p className="text-gray-400 text-sm mt-2">
                Press F3 to focus on search
              </p>
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Search Tips
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">
                Search Options:
              </h4>
              <ul className="space-y-1">
                <li>• Search by product name</li>
                <li>• Search by barcode</li>
                <li>• Partial matches supported</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">
                Keyboard Shortcuts:
              </h4>
              <ul className="space-y-1">
                <li>• F3 - Focus search field</li>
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

export default QuickSearch;
