import React, { useState, useEffect } from "react";
import { Search, ArrowLeft, Eye } from "lucide-react";
import { Link } from "react-router-dom";

interface Product {
  id: number;
  barcode: string;
  name: string;
  selling_price: number;
  category_name: string;
}

const ViewSellingPrice: React.FC = () => {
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
          product.barcode.includes(searchTerm)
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
          SELECT p.id, p.barcode, p.name, p.selling_price, c.name as category_name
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
              View Selling Price at Search Window
            </h1>
            <p className="text-gray-600 mt-1">
              Quick price lookup for products
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center mb-4">
            <Eye className="text-blue-600 mr-2" size={24} />
            <h2 className="text-xl font-semibold text-gray-900">
              Price Lookup
            </h2>
          </div>

          <div className="relative mb-6">
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={20}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by product name or barcode for price..."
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
              <span className="mx-auto text-gray-400 mb-4 text-4xl font-bold">
                KSH
              </span>
              <p className="text-gray-500">
                No products found matching "{searchTerm}"
              </p>
            </div>
          )}

          {!isLoading && filteredProducts.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Price Results ({filteredProducts.length} found)
              </h3>
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 text-lg">
                        {product.name}
                      </h4>
                      <div className="flex items-center text-sm text-gray-600 mt-1">
                        <span className="mr-4">Barcode: {product.barcode}</span>
                        <span className="bg-gray-100 px-2 py-1 rounded text-xs">
                          {product.category_name || "Uncategorized"}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center text-3xl font-bold text-green-600">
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
              <span className="mx-auto text-gray-400 mb-4 text-6xl font-bold">
                KSH
              </span>
              <p className="text-gray-500 text-lg">
                Start typing to view selling prices
              </p>
              <p className="text-gray-400 text-sm mt-2">
                Enter product name or barcode
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ViewSellingPrice;
