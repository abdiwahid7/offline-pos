import React, { useState, useEffect } from "react";
import {
  RotateCcw,
  Search,
  Trash2,
  Save,
  ArrowLeft,
  Receipt,
} from "lucide-react";
import { Link } from "react-router-dom";

interface Sale {
  id: number;
  invoice_number: string;
  customer_name: string;
  total_amount: number;
  sale_date: string;
  payment_method: string;
}

interface SaleItem {
  id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

interface ReturnItem {
  product_id: number;
  product_name: string;
  original_quantity: number;
  return_quantity: number;
  unit_price: number;
  total_refund: number;
  reason: string;
}

const NewSalesReturn: React.FC = () => {
  const [sales, setSales] = useState<Sale[]>([]);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [saleItems, setSaleItems] = useState<SaleItem[]>([]);
  const [returnItems, setReturnItems] = useState<ReturnItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [returnReason, setReturnReason] = useState("");
  const [notes, setNotes] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadRecentSales();
  }, []);

  const loadRecentSales = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(`
          SELECT s.*, c.name as customer_name
          FROM sales s
          LEFT JOIN customers c ON s.customer_id = c.id
          WHERE s.status = 'completed'
          ORDER BY s.created_at DESC
          LIMIT 50
        `);
        setSales(result || []);
      } else {
        // Mock data for development
        setSales([
          {
            id: 1,
            invoice_number: "INV-001",
            customer_name: "John Smith",
            total_amount: 299.99,
            sale_date: "2024-01-20",
            payment_method: "cash",
          },
          {
            id: 2,
            invoice_number: "INV-002",
            customer_name: "Sarah Wilson",
            total_amount: 1199.99,
            sale_date: "2024-01-19",
            payment_method: "card",
          },
        ]);
      }
    } catch (error) {
      console.error("Error loading sales:", error);
    }
  };

  const loadSaleItems = async (saleId: number) => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(
          `
          SELECT si.*, p.name as product_name
          FROM sale_items si
          JOIN products p ON si.product_id = p.id
          WHERE si.sale_id = ?
        `,
          [saleId]
        );
        setSaleItems(result || []);
      } else {
        // Mock data for development
        setSaleItems([
          {
            id: 1,
            product_id: 1,
            product_name: "Smartphone",
            quantity: 1,
            unit_price: 299.99,
            total_price: 299.99,
          },
        ]);
      }
    } catch (error) {
      console.error("Error loading sale items:", error);
    }
  };

  const handleSaleSelect = (sale: Sale) => {
    setSelectedSale(sale);
    setReturnItems([]);
    loadSaleItems(sale.id);
  };

  const addToReturn = (item: SaleItem) => {
    const existingReturn = returnItems.find(
      (r) => r.product_id === item.product_id
    );

    if (existingReturn) {
      if (existingReturn.return_quantity < item.quantity) {
        updateReturnQuantity(
          item.product_id,
          existingReturn.return_quantity + 1
        );
      }
    } else {
      const newReturn: ReturnItem = {
        product_id: item.product_id,
        product_name: item.product_name,
        original_quantity: item.quantity,
        return_quantity: 1,
        unit_price: item.unit_price,
        total_refund: item.unit_price,
        reason: "",
      };
      setReturnItems([...returnItems, newReturn]);
    }
  };

  const updateReturnQuantity = (productId: number, newQuantity: number) => {
    setReturnItems(
      returnItems.map((item) => {
        if (item.product_id === productId) {
          const quantity = Math.min(newQuantity, item.original_quantity);
          return {
            ...item,
            return_quantity: quantity,
            total_refund: quantity * item.unit_price,
          };
        }
        return item;
      })
    );
  };

  const updateReturnReason = (productId: number, reason: string) => {
    setReturnItems(
      returnItems.map((item) =>
        item.product_id === productId ? { ...item, reason } : item
      )
    );
  };

  const removeFromReturn = (productId: number) => {
    setReturnItems(returnItems.filter((item) => item.product_id !== productId));
  };

  const calculateTotalRefund = () => {
    return returnItems.reduce((sum, item) => sum + item.total_refund, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSale || returnItems.length === 0) {
      alert("Please select a sale and add items to return");
      return;
    }

    const hasEmptyReasons = returnItems.some((item) => !item.reason.trim());
    if (hasEmptyReasons) {
      alert("Please provide return reasons for all items");
      return;
    }

    setIsLoading(true);
    try {
      if (window.electronAPI) {
        // Create sales return record
        const returnResult = await window.electronAPI.query(
          `
          INSERT INTO sales_returns (original_sale_id, customer_id, total_refund, return_reason, notes, status)
          VALUES (?, ?, ?, ?, ?, 'completed')
        `,
          [
            selectedSale.id,
            null, // customer_id would be from original sale
            calculateTotalRefund(),
            returnReason,
            notes,
          ]
        );

        const returnId = returnResult.lastInsertRowid;

        // Add return items and update stock
        for (const item of returnItems) {
          await window.electronAPI.query(
            `
            INSERT INTO sales_return_items (return_id, product_id, quantity_returned, unit_price, total_refund, reason)
            VALUES (?, ?, ?, ?, ?, ?)
          `,
            [
              returnId,
              item.product_id,
              item.return_quantity,
              item.unit_price,
              item.total_refund,
              item.reason,
            ]
          );

          // Update product stock (increase)
          await window.electronAPI.query(
            `
            UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?
          `,
            [item.return_quantity, item.product_id]
          );

          // Record stock movement
          await window.electronAPI.query(
            `
            INSERT INTO stock_movements (product_id, movement_type, quantity, reference_type, reference_id, notes)
            VALUES (?, 'in', ?, 'sales_return', ?, ?)
          `,
            [
              item.product_id,
              item.return_quantity,
              returnId,
              `Sales return: ${item.reason}`,
            ]
          );
        }

        alert("Sales return processed successfully!");

        // Reset form
        setSelectedSale(null);
        setSaleItems([]);
        setReturnItems([]);
        setReturnReason("");
        setNotes("");
        loadRecentSales();
      }
    } catch (error) {
      console.error("Error processing return:", error);
      alert("Failed to process sales return");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredSales = sales.filter(
    (sale) =>
      sale.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sale.customer_name.toLowerCase().includes(searchTerm.toLowerCase())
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
              New Sales Return
            </h1>
            <p className="text-gray-600 mt-1">
              Process customer returns and refunds (Ctrl+F5)
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Sales Selection */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center mb-4">
              <Search className="text-blue-600 mr-2" size={24} />
              <h2 className="text-xl font-semibold text-gray-900">
                Select Original Sale
              </h2>
            </div>

            <div className="relative mb-4">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={20}
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by invoice number or customer..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="max-h-96 overflow-y-auto space-y-2">
              {filteredSales.map((sale) => (
                <div
                  key={sale.id}
                  onClick={() => handleSaleSelect(sale)}
                  className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                    selectedSale?.id === sale.id
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {sale.invoice_number}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {sale.customer_name}
                      </p>
                      <p className="text-sm text-gray-500">
                        {new Date(sale.sale_date).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">{`KSH${sale.total_amount.toFixed(
                        2
                      )}`}</p>
                      <p className="text-sm text-gray-500 capitalize">
                        {sale.payment_method}
                      </p>
                    </div>
                  </div>
                </div>
              ))}

              {filteredSales.length === 0 && (
                <div className="text-center py-8">
                  <Receipt className="mx-auto text-gray-400 mb-4" size={48} />
                  <p className="text-gray-500">No sales found</p>
                  {searchTerm && (
                    <p className="text-sm text-gray-400">
                      Try adjusting your search term
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Return Processing */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center mb-4">
              <RotateCcw className="text-red-600 mr-2" size={24} />
              <h2 className="text-xl font-semibold text-gray-900">
                Process Return
              </h2>
            </div>

            {selectedSale ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-blue-900">
                    {selectedSale.invoice_number}
                  </h3>
                  <p className="text-blue-700">
                    Customer: {selectedSale.customer_name}
                  </p>
                  <p className="text-blue-600">
                    Original Amount:{" "}
                    {`KSH${selectedSale.total_amount.toFixed(2)}`}
                  </p>
                  <p className="text-sm text-blue-600">
                    Date:{" "}
                    {new Date(selectedSale.sale_date).toLocaleDateString()}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Return Reason
                  </label>
                  <select
                    value={returnReason}
                    onChange={(e) => setReturnReason(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">Select Return Reason</option>
                    <option value="Defective Product">Defective Product</option>
                    <option value="Wrong Item">Wrong Item</option>
                    <option value="Customer Changed Mind">
                      Customer Changed Mind
                    </option>
                    <option value="Damaged in Transit">
                      Damaged in Transit
                    </option>
                    <option value="Not as Described">Not as Described</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Additional Notes
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Additional notes about this return"
                  />
                </div>

                {/* Sale Items */}
                <div className="border-t pt-4">
                  <h3 className="font-semibold text-gray-900 mb-3">
                    Original Sale Items
                  </h3>

                  {saleItems.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Receipt size={48} className="mx-auto mb-4 opacity-30" />
                      <p>Loading sale items...</p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {saleItems.map((item) => (
                        <div
                          key={item.id}
                          className="border border-gray-200 rounded-lg p-3"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div>
                              <h4 className="font-medium text-gray-900">
                                {item.product_name}
                              </h4>
                              <p className="text-sm text-gray-600">
                                Sold: {item.quantity} ×{" "}
                                {`KSH${item.unit_price.toFixed(2)}`} ={" "}
                                {`KSH${item.total_price.toFixed(2)}`}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => addToReturn(item)}
                              className="bg-red-100 text-red-700 px-3 py-1 rounded text-sm hover:bg-red-200 transition-colors"
                            >
                              Add to Return
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Return Items */}
                <div className="border-t pt-4">
                  <h3 className="font-semibold text-gray-900 mb-3">
                    Items to Return
                  </h3>

                  {returnItems.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <RotateCcw
                        size={48}
                        className="mx-auto mb-4 opacity-30"
                      />
                      <p>No items selected for return</p>
                      <p className="text-sm">
                        Click "Add to Return" on items above
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                      {returnItems.map((item) => (
                        <div
                          key={item.product_id}
                          className="border border-red-200 rounded-lg p-3 bg-red-50"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium text-gray-900">
                              {item.product_name}
                            </h4>
                            <button
                              type="button"
                              onClick={() => removeFromReturn(item.product_id)}
                              className="text-red-600 hover:text-red-800"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>

                          <div className="grid grid-cols-3 gap-2 mb-2">
                            <div>
                              <label className="block text-xs text-gray-600 mb-1">
                                Return Qty
                              </label>
                              <input
                                type="number"
                                min="1"
                                max={item.original_quantity}
                                value={item.return_quantity}
                                onChange={(e) =>
                                  updateReturnQuantity(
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
                              <div className="px-2 py-1 text-sm bg-gray-100 rounded font-medium">
                                {`KSH${item.unit_price.toFixed(2)}`}
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs text-gray-600 mb-1">
                                Refund
                              </label>
                              <div className="px-2 py-1 text-sm bg-red-100 rounded font-medium text-red-700">
                                {`KSH${item.total_refund.toFixed(2)}`}
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs text-gray-600 mb-1">
                              Specific Reason
                            </label>
                            <input
                              type="text"
                              value={item.reason}
                              onChange={(e) =>
                                updateReturnReason(
                                  item.product_id,
                                  e.target.value
                                )
                              }
                              className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                              placeholder="Specific reason for this item"
                              required
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {returnItems.length > 0 && (
                    <div className="border-t pt-4 mt-4">
                      <div className="flex justify-between items-center text-lg font-semibold">
                        <span>Total Refund Amount:</span>
                        <span className="text-red-600">{`KSH${calculateTotalRefund().toFixed(
                          2
                        )}`}</span>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={
                    isLoading || returnItems.length === 0 || !returnReason
                  }
                  className="w-full bg-red-600 text-white py-3 px-4 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                >
                  {isLoading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : (
                    <>
                      <Save size={20} className="mr-2" />
                      Process Return
                    </>
                  )}
                </button>
              </form>
            ) : (
              <div className="text-center py-12">
                <Receipt className="mx-auto text-gray-400 mb-4" size={48} />
                <p className="text-gray-500">
                  Select a sale to process returns
                </p>
                <p className="text-sm text-gray-400">
                  Choose from recent sales on the left
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Return Summary */}
        {returnItems.length > 0 && (
          <div className="mt-6 bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Return Summary
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
              <div className="bg-red-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-red-600">
                  {returnItems.length}
                </div>
                <div className="text-sm text-gray-600">Items to Return</div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-yellow-600">
                  {returnItems.reduce(
                    (sum, item) => sum + item.return_quantity,
                    0
                  )}
                </div>
                <div className="text-sm text-gray-600">Total Quantity</div>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">
                  {`KSH${(
                    calculateTotalRefund() /
                      returnItems.reduce(
                        (sum, item) => sum + item.return_quantity,
                        0
                      ) || 0
                  ).toFixed(2)}`}
                </div>
                <div className="text-sm text-gray-600">Avg Unit Refund</div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-red-600">
                  {`KSH${calculateTotalRefund().toFixed(2)}`}
                </div>
                <div className="text-sm text-gray-600">Total Refund</div>
              </div>
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="mt-6 bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            How to Process Returns
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-gray-600">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Steps:</h4>
              <ol className="space-y-1 list-decimal list-inside">
                <li>Search and select the original sale</li>
                <li>Choose items to return from the sale</li>
                <li>Set return quantities for each item</li>
                <li>Provide specific reasons for each item</li>
                <li>Select overall return reason</li>
                <li>Add any additional notes</li>
                <li>Process the return</li>
              </ol>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">
                Important Notes:
              </h4>
              <ul className="space-y-1">
                <li>• Stock levels will be automatically updated</li>
                <li>• Customer balance will be credited if applicable</li>
                <li>• Return reasons are required for tracking</li>
                <li>• Use Ctrl+F5 to quickly access this page</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewSalesReturn;
