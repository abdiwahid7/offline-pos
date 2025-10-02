import React, { useState, useEffect, useMemo, memo } from "react";
import ReceiptComponent, { ReceiptProps } from "../components/Receipt";
import { useAuth } from "../contexts/AuthContext";
import {
  Scan,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  DollarSign,
  ShoppingCart,
  User,
  Receipt,
} from "lucide-react";

interface CartItem {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  price: number;
  quantity: number;
  total: number;
}

interface Product {
  id: number;
  sku: string;
  barcode: string;
  name: string;
  selling_price: number;
  stock_quantity: number;
}

interface Customer {
  id: number;
  name: string;
  phone?: string;
  email?: string;
}

const POS: React.FC = () => {
  const { user } = useAuth();

  // Store info for receipt header (with taxRate)
  const [storeInfo, setStoreInfo] = useState({
    name: "",
    address: "",
    phone: "",
    email: "",
    taxRate: 0, // default to 0 if not set
    currency: "KES",
  });

  // Cart and product states
  const [cart, setCart] = useState<CartItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  // Customer states
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(
    null
  );
  const [customerName, setCustomerName] = useState("");
  const [isNewCustomer, setIsNewCustomer] = useState(false);

  // Input states
  const [barcode, setBarcode] = useState("");
  const [productSearchResults, setProductSearchResults] = useState<Product[]>(
    []
  );
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [amountPaid, setAmountPaid] = useState("");
  const [discountPercent, setDiscountPercent] = useState<number>(0);

  // Processing and receipt states
  const [isProcessing, setIsProcessing] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState<ReceiptProps | null>(null);

  interface PrinterSettings {
    type: string;
    name: string;
    [key: string]: unknown;
  }

  // Load store info on mount
  useEffect(() => {
    async function fetchStoreSettings() {
      if (window.electronAPI?.getStoreSettings) {
        const store = await window.electronAPI.getStoreSettings();
        setStoreInfo({
          name: store.name || "",
          address: store.address || "",
          phone: store.phone || "",
          email: store.email || "",
          taxRate: typeof store.taxRate === "number" ? store.taxRate : 0,
          currency: typeof store.currency === "string" ? store.currency : "KES",
        });
      }
    }
    fetchStoreSettings();
    // Listen for settings changes (if settings can change live)
    const handler = () => fetchStoreSettings();
    window.addEventListener("store-settings-updated", handler);
    return () => window.removeEventListener("store-settings-updated", handler);
  }, []);

  // Load products and customers on mount
  useEffect(() => {
    loadProducts();
    loadCustomers();
  }, []);

  const loadProducts = async () => {
    try {
      if (window.electronAPI) {
        const productList = await window.electronAPI.query(
          "SELECT * FROM products WHERE stock_quantity > 0 LIMIT 1000"
        );
        setProducts(productList);
      } else {
        // Mock data for development
        setProducts([
          {
            id: 1,
            sku: "COCA500ML",
            barcode: "1234567890123",
            name: "Coca Cola 500ml",
            selling_price: 299.99,
            stock_quantity: 15,
          },
          {
            id: 2,
            sku: "COCA1L",
            barcode: "2345678901234",
            name: "Coca Cola 1L",
            selling_price: 1199.99,
            stock_quantity: 8,
          },
          {
            id: 3,
            sku: "COFFEEB",
            barcode: "3456789012345",
            name: "Coffee Beans",
            selling_price: 15.99,
            stock_quantity: 50,
          },
        ]);
      }
    } catch (error) {
      console.error("Error loading products:", error);
    }
  };

  const loadCustomers = async () => {
    try {
      if (window.electronAPI) {
        const customerList = await window.electronAPI.query(
          "SELECT id, name, phone, email FROM customers ORDER BY name LIMIT 500"
        );
        setCustomers(customerList);
      } else {
        // Mock data for development
        setCustomers([
          {
            id: 1,
            name: "John Doe",
            phone: "123-456-7890",
            email: "john@example.com",
          },
          {
            id: 2,
            name: "Jane Smith",
            phone: "098-765-4321",
            email: "jane@example.com",
          },
        ]);
      }
    } catch (error) {
      console.error("Error loading customers:", error);
    }
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcode.trim()) return;

    // Search by barcode or name (case-insensitive)
    const searchTerm = barcode.trim().toLowerCase();
    const matches = products.filter(
      (p) =>
        p.barcode === searchTerm || p.name.toLowerCase().includes(searchTerm)
    );

    if (matches.length === 1) {
      addToCart(matches[0]);
      setBarcode("");
      setShowProductDropdown(false);
      setProductSearchResults([]);
    } else if (matches.length > 1) {
      setProductSearchResults(matches);
      setShowProductDropdown(true);
    } else {
      alert("Product not found");
      setShowProductDropdown(false);
      setProductSearchResults([]);
    }
  };

  const addToCart = (product: Product) => {
    const existingItem = cart.find((item) => item.sku === product.sku);

    if (existingItem) {
      updateQuantity(existingItem.id, existingItem.quantity + 1);
    } else {
      const newItem: CartItem = {
        id: Date.now().toString(),
        sku: product.sku,
        barcode: product.barcode,
        name: product.name,
        price: product.selling_price,
        quantity: 1,
        total: product.selling_price,
      };
      setCart([...cart, newItem]);
    }
  };

  const updateQuantity = (itemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(itemId);
      return;
    }

    setCart(
      cart.map((item) =>
        item.id === itemId
          ? { ...item, quantity: newQuantity, total: item.price * newQuantity }
          : item
      )
    );
  };

  const removeFromCart = (itemId: string) => {
    setCart(cart.filter((item) => item.id !== itemId));
  };

  const clearCart = () => {
    setCart([]);
    setSelectedCustomerId(null);
    setCustomerName("");
    setIsNewCustomer(false);
    setAmountPaid("");
    setDiscountPercent(0);
  };

  // Calculations
  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.total, 0);
  }, [cart]);

  const discountAmount = useMemo(() => {
    return (subtotal * discountPercent) / 100;
  }, [subtotal, discountPercent]);

  const total = useMemo(() => {
    const discountedSubtotal = subtotal - discountAmount;
    return discountedSubtotal > 0 ? discountedSubtotal : 0;
  }, [subtotal, discountAmount]);

  // Use dynamic taxRate from storeInfo
  const tax = useMemo(() => {
    const rate = typeof storeInfo.taxRate === "number" ? storeInfo.taxRate : 0;
    return total * rate;
  }, [total, storeInfo.taxRate]);

  const grandTotal = useMemo(() => {
    return total + tax;
  }, [total, tax]);

  const change = useMemo(() => {
    const paid = parseFloat(amountPaid) || 0;
    return paid - grandTotal;
  }, [amountPaid, grandTotal]);

  const handleCheckout = async () => {
    if (cart.length === 0) return;

    const paid = parseFloat(amountPaid) || 0;

    if (paymentMethod === "cash" && paid < grandTotal) {
      alert("Insufficient payment amount");
      return;
    }

    setIsProcessing(true);

    try {
      // Prepare sale data for backend
      const saleData = {
        items: cart.map((item) => ({
          sku: item.sku,
          barcode: item.barcode,
          quantity: item.quantity,
          price: item.price,
        })),
        subtotal,
        discountPercent,
        discountAmount,
        total: grandTotal,
        paid,
        paymentMethod,
        customerId: selectedCustomerId,
        customerName:
          isNewCustomer && customerName.trim() ? customerName.trim() : null,
        isNewCustomer,
        userId: user?.id,
      };

      // Record sale and update stock in backend
      const recordResult: {
        success: boolean;
        saleId?: number;
        message?: string;
      } = await window.electronAPI.invoke("record-sale", saleData);

      if (!recordResult.success) {
        alert(
          "Failed to record sale: " + (recordResult.message || "Unknown error")
        );
        setIsProcessing(false);
        return;
      }

      // Show receipt
      const now = new Date();
      const dateStr = now.toLocaleDateString("en-KE", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      const timeStr = now.toLocaleTimeString("en-KE", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      });
      setReceiptData({
        invoiceNumber: `INV-${Date.now()}`,
        date: dateStr,
        time: timeStr,
        items: cart.map((item) => ({
          sku: item.sku,
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          total: item.total,
        })),
        subtotal,
        discountPercent,
        discountAmount,
        tax,
        taxRate: storeInfo.taxRate,
        currency: storeInfo.currency,
        total: grandTotal,
        paid,
        change: paid - grandTotal,
        customerName: selectedCustomerId
          ? customers.find((c) => c.id === selectedCustomerId)?.name ||
            "Walk-in Customer"
          : isNewCustomer
          ? customerName || "New Customer"
          : "Walk-in Customer",
        storeName: storeInfo.name,
        storeAddress: storeInfo.address,
        storePhone: storeInfo.phone,
        storeEmail: storeInfo.email,
      });
      setShowReceipt(true);
      clearCart();

      // Reload products to reflect new stock/out of stock
      await loadProducts();

      setIsProcessing(false);
      // Notify dashboard and items dashboard to refresh
      window.dispatchEvent(new Event("dashboard-refresh"));
      window.dispatchEvent(new Event("items-refresh"));
    } catch (error) {
      console.error("Checkout error:", error);
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex h-full relative overflow-auto">
      {/* Receipt Modal */}
      {showReceipt && receiptData && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            background: "rgba(0,0,0,0.3)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              background: "#fff",
              padding: 24,
              borderRadius: 8,
              boxShadow: "0 2px 16px rgba(0,0,0,0.15)",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            {receiptData && <ReceiptComponent {...receiptData} />}
            <div
              style={{
                textAlign: "center",
                marginTop: 16,
                display: "flex",
                justifyContent: "center",
                gap: 16,
              }}
            >
              <button
                onClick={() => window.print()}
                style={{
                  background: "#059669",
                  color: "#fff",
                  padding: "8px 24px",
                  borderRadius: 6,
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Print Receipt
              </button>
              <button
                onClick={async () => {
                  // Fetch printer settings (type and name)
                  let printerSettings = null;
                  const electronAPI = window.electronAPI as unknown;
                  if (
                    (
                      electronAPI as {
                        getPrinterSettings?: () => Promise<PrinterSettings>;
                      }
                    ).getPrinterSettings
                  ) {
                    printerSettings = await (
                      electronAPI as {
                        getPrinterSettings: () => Promise<PrinterSettings>;
                      }
                    ).getPrinterSettings();
                  }
                  if (
                    !printerSettings ||
                    !printerSettings.type ||
                    !printerSettings.name
                  ) {
                    alert(
                      "No POS printer selected. Please configure in Settings."
                    );
                    return;
                  }
                  const result = await window.electronAPI.invoke(
                    "print-pos-receipt",
                    { ...receiptData, printer: printerSettings }
                  );
                  if (result && result.success) {
                    alert("Receipt sent to POS printer successfully!");
                  } else {
                    alert(
                      "Failed to print receipt: " +
                        (result?.message || "Unknown error")
                    );
                  }
                }}
                style={{
                  background: "#f59e42",
                  color: "#fff",
                  padding: "8px 24px",
                  borderRadius: 6,
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Print to POS Printer
              </button>
              <button
                onClick={() => setShowReceipt(false)}
                style={{
                  background: "#2563eb",
                  color: "#fff",
                  padding: "8px 24px",
                  borderRadius: 6,
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Close
              </button>
              <button
                onClick={() => {
                  setShowReceipt(false);
                  setCart([]);
                  setCustomerName("");
                  setSelectedCustomerId(null);
                  setAmountPaid("");
                  // Optionally reset other payment-related state here
                }}
                style={{
                  background: "#ef4444",
                  color: "#fff",
                  padding: "8px 24px",
                  borderRadius: 6,
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Cancel Sale
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Left Panel - Products and Cart */}
      <div className="flex-1 bg-white p-6 overflow-x-auto min-w-0">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Point of Sale
          </h1>

          {/* Barcode Scanner */}
          <form
            onSubmit={handleBarcodeSubmit}
            className="flex gap-2 mb-6"
            autoComplete="off"
          >
            <div className="flex-1 relative">
              <Scan
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={20}
              />
              <input
                type="text"
                value={barcode}
                onChange={(e) => {
                  setBarcode(e.target.value);
                  // Live search for dropdown
                  const searchTerm = e.target.value.trim().toLowerCase();
                  if (searchTerm.length > 0) {
                    const matches = products.filter(
                      (p) =>
                        p.barcode === searchTerm ||
                        p.name.toLowerCase().includes(searchTerm)
                    );
                    setProductSearchResults(matches);
                    setShowProductDropdown(matches.length > 1);
                  } else {
                    setProductSearchResults([]);
                    setShowProductDropdown(false);
                  }
                }}
                placeholder="Scan barcode or search product name..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                autoFocus
                autoComplete="off"
              />
              {/* Dropdown for multiple product matches */}
              {showProductDropdown &&
                Array.isArray(productSearchResults) &&
                productSearchResults.length > 1 && (
                  <div className="absolute left-0 right-0 mt-1 bg-white border border-gray-300 rounded shadow-lg z-10 max-h-48 overflow-y-auto">
                    {productSearchResults.map((product) => (
                      <div
                        key={product.id}
                        className="px-4 py-2 hover:bg-blue-100 cursor-pointer flex justify-between items-center"
                        onClick={() => {
                          addToCart(product);
                          setBarcode("");
                          setShowProductDropdown(false);
                          setProductSearchResults([]);
                        }}
                      >
                        <span>{product.name}</span>
                        <span className="text-xs text-gray-500">
                          {product.barcode}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
            </div>
            <button
              type="submit"
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Add
            </button>
          </form>
        </div>

        {/* Shopping Cart */}
        <div className="bg-gray-50 rounded-lg p-4 max-h-[400px] overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center">
              <ShoppingCart className="mr-2" size={20} />
              Shopping Cart ({cart.length} items)
            </h2>
            {cart.length > 0 && (
              <button
                onClick={clearCart}
                className="text-red-600 hover:text-red-800 text-sm"
              >
                Clear Cart
              </button>
            )}
          </div>

          {cart.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <ShoppingCart size={48} className="mx-auto mb-4 opacity-30" />
              <p>Cart is empty</p>
              <p className="text-sm">Scan a product to get started</p>
            </div>
          ) : (
            <div className="space-y-2">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between bg-white p-3 rounded border"
                >
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">{item.name}</h3>
                    <p className="text-xs text-gray-500">SKU: {item.sku}</p>
                    <p className="text-sm text-gray-500">
                      {storeInfo.currency} {item.price.toFixed(2)} each
                    </p>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="p-1 rounded text-gray-500 hover:bg-gray-200"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="w-8 text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="p-1 rounded text-gray-500 hover:bg-gray-200"
                    >
                      <Plus size={16} />
                    </button>
                    <span className="w-16 text-right font-semibold">
                      {storeInfo.currency} {item.total.toFixed(2)}
                    </span>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="p-1 rounded text-red-500 hover:bg-red-100"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Panel - Checkout */}
      <div className="w-96 bg-gray-100 p-6 border-l overflow-x-auto">
        <div className="bg-white rounded-lg p-6 mb-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Order Summary
          </h2>

          {/* Discount Input */}
          <div className="mb-4">
            <label
              htmlFor="discount"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Discount (%)
            </label>
            <input
              id="discount"
              type="number"
              min={0}
              max={100}
              step={0.01}
              value={isNaN(discountPercent) ? "" : discountPercent}
              onChange={(e) => {
                let val = parseFloat(e.target.value);
                if (isNaN(val) || val < 0) {
                  val = 0;
                } else if (val > 100) {
                  val = 100;
                }
                setDiscountPercent(val);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="0"
            />
          </div>

          <div className="space-y-2 mb-4">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>
                {storeInfo.currency} {subtotal.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Discount ({discountPercent.toFixed(2)}%):</span>
              <span>
                -{storeInfo.currency} {discountAmount.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>
                Tax (
                {typeof storeInfo.taxRate === "number"
                  ? (storeInfo.taxRate * 100).toFixed(2)
                  : "0.00"}
                %):
              </span>
              <span>
                {storeInfo.currency} {tax.toFixed(2)}
              </span>
            </div>
            <div className="border-t pt-2">
              <div className="flex justify-between font-semibold text-lg">
                <span>Total:</span>
                <span>
                  {storeInfo.currency} {grandTotal.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Info */}
        <div className="bg-white rounded-lg p-6 mb-4">
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
            <User className="mr-2" size={16} />
            Customer
          </h3>
          <div className="space-y-3">
            <select
              value={selectedCustomerId || ""}
              onChange={(e) => {
                const value = e.target.value;
                if (value === "walk-in") {
                  setSelectedCustomerId(null);
                  setCustomerName("");
                  setIsNewCustomer(false);
                } else if (value === "new") {
                  setSelectedCustomerId(null);
                  setCustomerName("");
                  setIsNewCustomer(true);
                } else {
                  setSelectedCustomerId(parseInt(value));
                  setCustomerName("");
                  setIsNewCustomer(false);
                }
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="walk-in">Walk-in Customer</option>
              <option value="new">New Customer</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id.toString()}>
                  {customer.name}
                </option>
              ))}
            </select>

            {isNewCustomer && (
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter new customer name"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            )}

            {selectedCustomerId && (
              <div className="text-sm text-gray-600">
                {(() => {
                  const customer = customers.find(
                    (c) => c.id === selectedCustomerId
                  );
                  return customer ? (
                    <div>
                      <p>
                        <strong>{customer.name}</strong>
                      </p>
                      {customer.phone && <p>Phone: {customer.phone}</p>}
                      {customer.email && <p>Email: {customer.email}</p>}
                    </div>
                  ) : null;
                })()}
              </div>
            )}
          </div>
        </div>

        {/* Payment */}
        <div className="bg-white rounded-lg p-6 mb-4">
          <h3 className="font-semibold text-gray-900 mb-3">Payment Method</h3>
          <div className="space-y-2 mb-4">
            <label className="flex items-center">
              <input
                type="radio"
                value="cash"
                checked={paymentMethod === "cash"}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="mr-2"
              />
              <DollarSign size={16} className="mr-1" />
              Cash
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                value="credit"
                checked={paymentMethod === "credit"}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="mr-2"
              />
              <CreditCard size={16} className="mr-1" />
              Credit
            </label>
          </div>

          {paymentMethod === "cash" && (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Amount Paid
                </label>
                <div className="relative">
                  <DollarSign
                    className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                    size={16}
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={isNaN(Number(amountPaid)) ? "" : amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    placeholder="0.00"
                    className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              {amountPaid && (
                <div className="bg-gray-50 p-3 rounded">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Change:</span>
                    <span
                      className={`font-bold ${
                        change >= 0 ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {storeInfo.currency} {Math.abs(change).toFixed(2)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Checkout Button */}
        <button
          onClick={handleCheckout}
          disabled={
            cart.length === 0 ||
            isProcessing ||
            (paymentMethod === "cash" && change < 0)
          }
          className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
        >
          {isProcessing ? (
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
          ) : (
            <Receipt className="mr-2" size={20} />
          )}
          {isProcessing ? "Processing..." : "Complete Sale"}
        </button>
      </div>
    </div>
  );
};

export default memo(POS);
