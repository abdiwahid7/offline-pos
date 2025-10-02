import React, { useState, useEffect } from "react";
import { ShoppingBag, Save, ArrowLeft, Search, Package } from "lucide-react";
import { Link } from "react-router-dom";

interface Product {
  id: number;
  barcode: string;
  name: string;
  buying_price: number;
  selling_price: number;
  stock_quantity: number;
  unit_of_measure: string;
  category_name: string;
}

interface Supplier {
  id: number;
  name: string;
  contact_person: string;
}

interface PurchaseItem {
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

const QuickPurchase: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSupplier, setSelectedSupplier] = useState("");
  const [purchaseItems, setPurchaseItems] = useState<PurchaseItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadProducts();
    loadSuppliers();
  }, []);

  const loadProducts = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(`
          SELECT p.*, c.name as category_name
          FROM products p
          LEFT JOIN categories c ON p.category_id = c.id
          ORDER BY p.name
        `);
        setProducts(result);
      }
    } catch (error) {
      console.error("Error loading products:", error);
    }
  };

  const loadSuppliers = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(
          "SELECT * FROM suppliers ORDER BY name"
        );
        setSuppliers(result);
      }
    } catch (error) {
      console.error("Error loading suppliers:", error);
    }
  };

  const filteredProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.barcode.includes(searchTerm)
  );

  const addToPurchase = (product: Product) => {
    const existingItem = purchaseItems.find(
      (item) => item.product_id === product.id
    );

    if (existingItem) {
      setPurchaseItems(
        purchaseItems.map((item) =>
          item.product_id === product.id
            ? {
                ...item,
                quantity: item.quantity + 1,
                total_price: (item.quantity + 1) * item.unit_price,
              }
            : item
        )
      );
    } else {
      const newItem: PurchaseItem = {
        product_id: product.id,
        product_name: product.name,
        quantity: 1,
        unit_price: product.buying_price,
        total_price: product.buying_price,
      };
      setPurchaseItems([...purchaseItems, newItem]);
    }
  };

  const updateQuantity = (productId: number, newQuantity: number) => {
    if (newQuantity <= 0) {
      setPurchaseItems(
        purchaseItems.filter((item) => item.product_id !== productId)
      );
      return;
    }

    setPurchaseItems(
      purchaseItems.map((item) =>
        item.product_id === productId
          ? {
              ...item,
              quantity: newQuantity,
              total_price: newQuantity * item.unit_price,
            }
          : item
      )
    );
  };

  const updateUnitPrice = (productId: number, newPrice: number) => {
    setPurchaseItems(
      purchaseItems.map((item) =>
        item.product_id === productId
          ? {
              ...item,
              unit_price: newPrice,
              total_price: item.quantity * newPrice,
            }
          : item
      )
    );
  };

  const calculateTotal = () => {
    return purchaseItems.reduce((sum, item) => sum + item.total_price, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (purchaseItems.length === 0 || !selectedSupplier) return;

    setIsLoading(true);
    try {
      if (window.electronAPI) {
        // Create purchase record
        const purchaseResult = await window.electronAPI.query(
          `
          INSERT INTO purchases (supplier_id, user_id, total_amount, status)
          VALUES (?, 1, ?, 'completed')
        `,
          [selectedSupplier, calculateTotal()]
        );

        const purchaseId = purchaseResult.lastInsertRowid;

        // Add purchase items
        for (const item of purchaseItems) {
          await window.electronAPI.query(
            `
            INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_price, total_price)
            VALUES (?, ?, ?, ?, ?)
          `,
            [
              purchaseId,
              item.product_id,
              item.quantity,
              item.unit_price,
              item.total_price,
            ]
          );

          // Update product stock
          await window.electronAPI.query(
            `
            UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?
          `,
            [item.quantity, item.product_id]
          );

          // Record stock movement
          await window.electronAPI.query(
            `
            INSERT INTO stock_movements (product_id, movement_type, quantity, reference_type, reference_id)
            VALUES (?, 'in', ?, 'purchase', ?)
          `,
            [item.product_id, item.quantity, purchaseId]
          );
        }

        alert("Quick purchase completed successfully!");
        setPurchaseItems([]);
        setSelectedSupplier("");
        loadProducts();
      }
    } catch (error) {
      console.error("Error completing purchase:", error);
      alert("Failed to complete purchase");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: KeyboardEvent) => {
    if (e.ctrlKey && e.key === "b") {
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
            <h1 className="text-3xl font-bold text-gray-900">Quick Purchase</h1>
            <p className="text-gray-600 mt-1">
              Fast product purchasing and stock updates (Ctrl+B)
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Product Selection */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center mb-4">
              <Search className="text-blue-600 mr-2" size={24} />
              <h2 className="text-xl font-semibold text-gray-900">
                Select Products
              </h2>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Supplier
              </label>
              <select
                value={selectedSupplier}
                onChange={(e) => setSelectedSupplier(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select Supplier</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative mb-4">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={20}
              />
              <input
                id="search-input"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products to purchase..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="max-h-96 overflow-y-auto space-y-2">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  onClick={() => addToPurchase(product)}
                  className="p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {product.name}
                      </h3>
                      <p className="text-sm text-gray-600">{product.barcode}</p>
                      <p className="text-sm text-gray-500">
                        Stock: {product.stock_quantity}{" "}
                        {product.unit_of_measure}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-green-600">
                        KSH{product.buying_price.toFixed(2)}
                      </p>
                      <p className="text-sm text-gray-500">Cost Price</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Purchase Cart */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <ShoppingBag className="text-green-600 mr-2" size={24} />
                <h2 className="text-xl font-semibold text-gray-900">
                  Purchase Order
                </h2>
              </div>
              {purchaseItems.length > 0 && (
                <button
                  onClick={() => setPurchaseItems([])}
                  className="text-red-600 hover:text-red-800 text-sm"
                >
                  Clear All
                </button>
              )}
            </div>

            {purchaseItems.length === 0 ? (
              <div className="text-center py-12">
                <Package className="mx-auto text-gray-400 mb-4" size={48} />
                <p className="text-gray-500">No items in purchase order</p>
                <p className="text-sm text-gray-400">
                  Click on products to add them
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="space-y-3 mb-6 max-h-64 overflow-y-auto">
                  {purchaseItems.map((item) => (
                    <div
                      key={item.product_id}
                      className="border border-gray-200 rounded-lg p-3"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium text-gray-900">
                          {item.product_name}
                        </h3>
                        <button
                          type="button"
                          onClick={() =>
                            setPurchaseItems(
                              purchaseItems.filter(
                                (i) => i.product_id !== item.product_id
                              )
                            )
                          }
                          className="text-red-600 hover:text-red-800"
                        >
                          ×
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">
                            Quantity
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) =>
                              updateQuantity(
                                item.product_id,
                                parseInt(e.target.value) || 0
                              )
                            }
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">
                            Unit Price
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            value={item.unit_price}
                            onChange={(e) =>
                              updateUnitPrice(
                                item.product_id,
                                parseFloat(e.target.value) || 0
                              )
                            }
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">
                            Total
                          </label>
                          <div className="px-2 py-1 text-sm bg-gray-100 rounded font-medium">
                            KSH{item.total_price.toFixed(2)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-4 mb-6">
                  <div className="flex justify-between items-center text-lg font-semibold">
                    <span>Total Purchase Amount:</span>
                    <span className="text-green-600">
                      KSH{calculateTotal().toFixed(2)}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={
                    isLoading || purchaseItems.length === 0 || !selectedSupplier
                  }
                  className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                >
                  {isLoading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : (
                    <>
                      <Save size={20} className="mr-2" />
                      Complete Purchase
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Purchase Summary */}
        {purchaseItems.length > 0 && (
          <div className="mt-6 bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Purchase Summary
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">
                  {purchaseItems.length}
                </div>
                <div className="text-sm text-gray-600">Items</div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {purchaseItems.reduce((sum, item) => sum + item.quantity, 0)}
                </div>
                <div className="text-sm text-gray-600">Total Quantity</div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">
                  KSH
                  {(
                    calculateTotal() /
                    purchaseItems.reduce((sum, item) => sum + item.quantity, 0)
                  ).toFixed(2)}
                </div>
                <div className="text-sm text-gray-600">Avg Unit Cost</div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-yellow-600">
                  KSH{calculateTotal().toFixed(2)}
                </div>
                <div className="text-sm text-gray-600">Total Cost</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuickPurchase;
