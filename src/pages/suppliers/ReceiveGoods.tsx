import React, { useState, useEffect } from "react";
import { Package, Plus, Trash2, Save, Search } from "lucide-react";

interface Supplier {
  id: number;
  name: string;
  contact_person: string;
  phone: string;
  email: string;
}

interface Product {
  id: number;
  name: string;
  barcode: string;
  cost_price: number;
  selling_price: number;
  stock_quantity: number;
}

interface GoodsReceiptItem {
  product_id: number;
  product_name: string;
  quantity_received: number;
  unit_cost: number;
  total_cost: number;
}

export default function ReceiveGoods() {
  // State declarations (must be at the top)
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<number | "">("");
  const [receiptItems, setReceiptItems] = useState<GoodsReceiptItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [receiptNumber, setReceiptNumber] = useState("");

  useEffect(() => {
    loadSuppliers();
    loadProducts();
    generateReceiptNumber();
  }, []);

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

  const loadProducts = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(
          "SELECT * FROM products ORDER BY name"
        );
        setProducts(result);
      }
    } catch (error) {
      console.error("Error loading products:", error);
    }
  };

  const generateReceiptNumber = () => {
    const now = new Date();
    const ref = `GR${now.getFullYear()}${(now.getMonth() + 1)
      .toString()
      .padStart(2, "0")}${now.getDate().toString().padStart(2, "0")}${now
      .getHours()
      .toString()
      .padStart(2, "0")}${now.getMinutes().toString().padStart(2, "0")}`;
    setReceiptNumber(ref);
  };

  const addProductToReceipt = (product: Product) => {
    const existingItem = receiptItems.find(
      (item) => item.product_id === product.id
    );

    if (existingItem) {
      setReceiptItems(
        receiptItems.map((item) =>
          item.product_id === product.id
            ? {
                ...item,
                quantity_received: item.quantity_received + 1,
                total_cost: (item.quantity_received + 1) * item.unit_cost,
              }
            : item
        )
      );
    } else {
      const newItem: GoodsReceiptItem = {
        product_id: product.id,
        product_name: product.name,
        quantity_received: 1,
        unit_cost: product.cost_price,
        total_cost: product.cost_price,
      };
      setReceiptItems([...receiptItems, newItem]);
    }
  };

  const updateReceiptItem = (
    productId: number,
    field: keyof GoodsReceiptItem,
    value: number
  ) => {
    setReceiptItems(
      receiptItems.map((item) => {
        if (item.product_id === productId) {
          const updatedItem = { ...item, [field]: value };
          if (field === "quantity_received" || field === "unit_cost") {
            updatedItem.total_cost =
              updatedItem.quantity_received * updatedItem.unit_cost;
          }
          return updatedItem;
        }
        return item;
      })
    );
  };

  const removeReceiptItem = (productId: number) => {
    setReceiptItems(
      receiptItems.filter((item) => item.product_id !== productId)
    );
  };

  const saveGoodsReceipt = async () => {
    if (!selectedSupplier || receiptItems.length === 0) {
      alert("Please select a supplier and add at least one item");
      return;
    }

    setLoading(true);
    try {
      if (window.electronAPI) {
        // Save goods receipt header
        const totalAmount = receiptItems.reduce(
          (sum, item) => sum + item.total_cost,
          0
        );
        const receiptResult = await window.electronAPI.query(
          `INSERT INTO goods_receipts (supplier_id, receipt_number, date, total, status) 
           VALUES (?, ?, ?, ?, ?)`,
          [
            selectedSupplier,
            receiptNumber,
            new Date().toISOString().split("T")[0],
            totalAmount,
            "received",
          ]
        );

        const receiptId = receiptResult.lastInsertRowid;

        // Save goods receipt items and update stock
        for (const item of receiptItems) {
          // Save receipt item
          await window.electronAPI.query(
            `INSERT INTO goods_receipt_items (receipt_id, product_id, quantity_received, unit_cost, total_cost) 
             VALUES (?, ?, ?, ?, ?)`,
            [
              receiptId,
              item.product_id,
              item.quantity_received,
              item.unit_cost,
              item.total_cost,
            ]
          );

          // Update product stock
          await window.electronAPI.query(
            `UPDATE products SET stock_quantity = stock_quantity + ?, cost_price = ? WHERE id = ?`,
            [item.quantity_received, item.unit_cost, item.product_id]
          );
        }

        alert("Goods receipt saved successfully!");

        // Reset form
        setSelectedSupplier("");
        setReceiptItems([]);
        generateReceiptNumber();
      }
    } catch (error) {
      console.error("Error saving goods receipt:", error);
      alert("Error saving goods receipt");
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.barcode.includes(searchTerm)
  );

  const totalAmount = receiptItems.reduce(
    (sum, item) => sum + item.total_cost,
    0
  );

  return (
    <div className="p-6 h-screen overflow-y-auto">
      <div className="flex items-center gap-3 mb-6">
        <Package className="w-8 h-8 text-blue-600" />
        <h1 className="text-2xl font-bold text-gray-800">Receive Goods</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Panel - Receipt Form */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold mb-4">Goods Receipt Details</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reference Number
              </label>
              <input
                type="text"
                value={receiptNumber}
                onChange={(e) => setReceiptNumber(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Supplier
              </label>
              <select
                value={selectedSupplier}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedSupplier(val === "" ? "" : Number(val));
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select Supplier</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Receipt Date
              </label>
              <input
                type="date"
                defaultValue={new Date().toISOString().split("T")[0]}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Receipt Items (Current Entry) */}
          <div className="mt-6">
            <h3 className="text-md font-semibold mb-3">
              Items Received (Current Entry)
            </h3>
            {receiptItems.length === 0 ? (
              <p className="text-gray-500 text-center py-4">
                No items added yet
              </p>
            ) : (
              <div className="space-y-2">
                {receiptItems.map((item) => (
                  <div
                    key={item.product_id}
                    className="flex items-center gap-2 p-3 bg-gray-50 rounded-md"
                  >
                    <div className="flex-1">
                      <p className="font-medium">{item.product_name}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={item.quantity_received ?? 1}
                        onChange={(e) =>
                          updateReceiptItem(
                            item.product_id,
                            "quantity_received",
                            Number(e.target.value)
                          )
                        }
                        className="w-16 px-2 py-1 border border-gray-300 rounded text-center"
                        min="1"
                      />
                      <span className="text-sm text-gray-500">×</span>
                      <input
                        type="number"
                        value={item.unit_cost ?? 0}
                        onChange={(e) =>
                          updateReceiptItem(
                            item.product_id,
                            "unit_cost",
                            Number(e.target.value)
                          )
                        }
                        className="w-20 px-2 py-1 border border-gray-300 rounded text-center"
                        step="0.01"
                        min="0"
                      />
                      <span className="text-sm font-medium w-20 text-right">
                        {item.total_cost !== undefined
                          ? item.total_cost.toFixed(2)
                          : "0.00"}
                      </span>
                      <button
                        onClick={() => removeReceiptItem(item.product_id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}

                <div className="border-t pt-2 mt-4">
                  <div className="flex justify-between items-center font-semibold">
                    <span>Total Amount:</span>
                    <span>
                      {totalAmount !== undefined
                        ? totalAmount.toFixed(2)
                        : "0.00"}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={saveGoodsReceipt}
            disabled={loading || !selectedSupplier || receiptItems.length === 0}
            className="w-full mt-6 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-400 flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            {loading ? "Saving..." : "Save Goods Receipt"}
          </button>
        </div>

        {/* Right Panel - Product Selection */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold mb-4">Add Products</h2>

          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="max-h-96 overflow-y-auto space-y-2">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="flex items-center justify-between p-3 border border-gray-200 rounded-md hover:bg-gray-50 cursor-pointer"
                onClick={() => addProductToReceipt(product)}
              >
                <div className="flex-1">
                  <p className="font-medium">{product.name}</p>
                  <p className="text-sm text-gray-500">
                    Barcode: {product.barcode} | Current Stock:{" "}
                    {product.stock_quantity}
                  </p>
                  <p className="text-sm text-gray-600">
                    Cost:{" "}
                    {product.cost_price !== undefined
                      ? product.cost_price.toFixed(2)
                      : "0.00"}
                  </p>
                </div>
                <Plus className="w-5 h-5 text-blue-600" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
