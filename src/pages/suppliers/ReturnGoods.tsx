import React, { useState, useEffect } from 'react';
import { RotateCcw, Package, Plus, Trash2, Save, Search, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Supplier {
  id: number;
  name: string;
  contact_person: string;
}

interface Product {
  id: number;
  name: string;
  barcode: string;
  buying_price: number;
  stock_quantity: number;
  unit_of_measure: string;
}

interface ReturnItem {
  product_id: number;
  product_name: string;
  quantity_returned: number;
  unit_cost: number;
  total_cost: number;
  reason: string;
}

const ReturnGoods: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState('');
  const [returnItems, setReturnItems] = useState<ReturnItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [returnDate, setReturnDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadSuppliers();
    loadProducts();
    generateReferenceNumber();
  }, []);

  const loadSuppliers = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query('SELECT * FROM suppliers ORDER BY name');
        setSuppliers(result || []);
      }
    } catch (error) {
      console.error('Error loading suppliers:', error);
    }
  };

  const loadProducts = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query('SELECT * FROM products WHERE stock_quantity > 0 ORDER BY name');
        setProducts(result || []);
      }
    } catch (error) {
      console.error('Error loading products:', error);
    }
  };

  const generateReferenceNumber = () => {
    const now = new Date();
    const ref = `RG${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}${now.getHours().toString().padStart(2, '0')}${now.getMinutes().toString().padStart(2, '0')}`;
    setReferenceNumber(ref);
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.barcode.includes(searchTerm)
  );

  const addToReturn = (product: Product) => {
    const existingItem = returnItems.find(item => item.product_id === product.id);
    
    if (existingItem) {
      updateReturnItem(product.id, 'quantity_returned', existingItem.quantity_returned + 1);
    } else {
      const newItem: ReturnItem = {
        product_id: product.id,
        product_name: product.name,
        quantity_returned: 1,
        unit_cost: product.buying_price,
        total_cost: product.buying_price,
        reason: ''
      };
      setReturnItems([...returnItems, newItem]);
    }
  };

  const updateReturnItem = (productId: number, field: keyof ReturnItem, value: number | string) => {
    setReturnItems(returnItems.map(item => {
      if (item.product_id === productId) {
        const updatedItem = { ...item, [field]: value };
        if (field === 'quantity_returned' || field === 'unit_cost') {
          updatedItem.total_cost = updatedItem.quantity_returned * updatedItem.unit_cost;
        }
        return updatedItem;
      }
      return item;
    }));
  };

  const removeReturnItem = (productId: number) => {
    setReturnItems(returnItems.filter(item => item.product_id !== productId));
  };

  const calculateTotal = () => {
    return returnItems.reduce((sum, item) => sum + item.total_cost, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier || returnItems.length === 0) {
      alert('Please select a supplier and add at least one item to return');
      return;
    }

    setIsLoading(true);
    try {
      if (window.electronAPI) {
        // Create return record
        const returnResult = await window.electronAPI.query(`
          INSERT INTO goods_returns (supplier_id, reference_number, return_date, total_amount, notes, status)
          VALUES (?, ?, ?, ?, ?, 'pending')
        `, [selectedSupplier, referenceNumber, returnDate, calculateTotal(), notes]);

        const returnId = returnResult.lastInsertRowid;

        // Add return items and update stock
        for (const item of returnItems) {
          await window.electronAPI.query(`
            INSERT INTO goods_return_items (return_id, product_id, quantity_returned, unit_cost, total_cost, reason)
            VALUES (?, ?, ?, ?, ?, ?)
          `, [returnId, item.product_id, item.quantity_returned, item.unit_cost, item.total_cost, item.reason]);

          // Update product stock (decrease)
          await window.electronAPI.query(`
            UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?
          `, [item.quantity_returned, item.product_id]);

          // Record stock movement
          await window.electronAPI.query(`
            INSERT INTO stock_movements (product_id, movement_type, quantity, reference_type, reference_id, notes)
            VALUES (?, 'out', ?, 'return', ?, ?)
          `, [item.product_id, item.quantity_returned, returnId, `Return to supplier: ${item.reason}`]);
        }

        alert('Goods return processed successfully!');
        
        // Reset form
        setReturnItems([]);
        setSelectedSupplier('');
        setNotes('');
        generateReferenceNumber();
        loadProducts();
      }
    } catch (error) {
      console.error('Error processing return:', error);
      alert('Failed to process goods return');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6">
        <div className="flex items-center mb-4">
          <Link to="/" className="mr-4 p-2 hover:bg-gray-200 rounded-lg transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Return Goods</h1>
            <p className="text-gray-600 mt-1">Return defective or unwanted goods to suppliers</p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Return Form */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center mb-4">
              <RotateCcw className="text-red-600 mr-2" size={24} />
              <h2 className="text-xl font-semibold text-gray-900">Return Details</h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Reference Number
                  </label>
                  <input
                    type="text"
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Return Date
                  </label>
                  <input
                    type="date"
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div>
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
                  {suppliers.map(supplier => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Additional notes about this return"
                />
              </div>

              {/* Return Items */}
              <div className="border-t pt-4">
                <h3 className="font-semibold text-gray-900 mb-3">Items to Return</h3>
                
                {returnItems.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Package size={48} className="mx-auto mb-4 opacity-30" />
                    <p>No items selected for return</p>
                    <p className="text-sm">Search and add products from the right panel</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {returnItems.map((item) => (
                      <div key={item.product_id} className="border border-gray-200 rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium text-gray-900">{item.product_name}</h4>
                          <button
                            type="button"
                            onClick={() => removeReturnItem(item.product_id)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-2 mb-2">
                          <div>
                            <label className="block text-xs text-gray-600 mb-1">Quantity</label>
                            <input
                              type="number"
                              min="1"
                              value={item.quantity_returned}
                              onChange={(e) => updateReturnItem(item.product_id, 'quantity_returned', parseInt(e.target.value) || 0)}
                              className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-600 mb-1">Unit Cost</label>
                            <input
                              type="number"
                              step="0.01"
                              value={item.unit_cost}
                              onChange={(e) => updateReturnItem(item.product_id, 'unit_cost', parseFloat(e.target.value) || 0)}
                              className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-600 mb-1">Total</label>
                            <div className="px-2 py-1 text-sm bg-gray-100 rounded font-medium">
                              ${item.total_cost.toFixed(2)}
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs text-gray-600 mb-1">Return Reason</label>
                          <select
                            value={item.reason}
                            onChange={(e) => updateReturnItem(item.product_id, 'reason', e.target.value)}
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                          >
                            <option value="">Select Reason</option>
                            <option value="Defective">Defective</option>
                            <option value="Wrong Item">Wrong Item</option>
                            <option value="Damaged">Damaged in Transit</option>
                            <option value="Expired">Expired</option>
                            <option value="Overstock">Overstock</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {returnItems.length > 0 && (
                  <div className="border-t pt-4 mt-4">
                    <div className="flex justify-between items-center text-lg font-semibold">
                      <span>Total Return Amount:</span>
                      <span className="text-red-600">${calculateTotal().toFixed(2)}</span>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading || returnItems.length === 0 || !selectedSupplier}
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
          </div>

          {/* Product Selection */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center mb-4">
              <Search className="text-blue-600 mr-2" size={24} />
              <h2 className="text-xl font-semibold text-gray-900">Select Products to Return</h2>
            </div>

            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="max-h-96 overflow-y-auto space-y-2">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  onClick={() => addToReturn(product)}
                  className="p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900">{product.name}</h3>
                      <p className="text-sm text-gray-600">{product.barcode}</p>
                      <p className="text-sm text-gray-500">
                        Stock: {product.stock_quantity} {product.unit_of_measure}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">
                        ${product.buying_price.toFixed(2)}
                      </p>
                      <p className="text-sm text-gray-500">Cost Price</p>
                      <Plus className="text-blue-600 mt-1" size={16} />
                    </div>
                  </div>
                </div>
              ))}

              {filteredProducts.length === 0 && (
                <div className="text-center py-8">
                  <Package className="mx-auto text-gray-400 mb-4" size={48} />
                  <p className="text-gray-500">No products found</p>
                  {searchTerm && (
                    <p className="text-sm text-gray-400">Try adjusting your search term</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Return Summary */}
        {returnItems.length > 0 && (
          <div className="mt-6 bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Return Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
              <div className="bg-red-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-red-600">{returnItems.length}</div>
                <div className="text-sm text-gray-600">Items to Return</div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-yellow-600">
                  {returnItems.reduce((sum, item) => sum + item.quantity_returned, 0)}
                </div>
                <div className="text-sm text-gray-600">Total Quantity</div>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">
                  ${(calculateTotal() / returnItems.reduce((sum, item) => sum + item.quantity_returned, 0) || 0).toFixed(2)}
                </div>
                <div className="text-sm text-gray-600">Avg Unit Cost</div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-red-600">
                  ${calculateTotal().toFixed(2)}
                </div>
                <div className="text-sm text-gray-600">Total Return Value</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReturnGoods;