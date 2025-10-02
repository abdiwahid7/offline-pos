import React, { useState, useEffect } from 'react';
import { Settings, Package, Plus, Minus, Save, ArrowLeft, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Product {
  id: number;
  barcode: string;
  name: string;
  stock_quantity: number;
  unit_of_measure: string;
  category_name: string;
}

interface StockAdjustment {
  product_id: number;
  adjustment_type: 'increase' | 'decrease';
  quantity: number;
  reason: string;
  notes: string;
}

const AdjustStock: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [adjustmentData, setAdjustmentData] = useState<StockAdjustment>({
    product_id: 0,
    adjustment_type: 'increase',
    quantity: 0,
    reason: '',
    notes: ''
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadProducts();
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
      console.error('Error loading products:', error);
    }
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.barcode.includes(searchTerm)
  );

  const handleProductSelect = (product: Product) => {
    setSelectedProduct(product);
    setAdjustmentData({
      ...adjustmentData,
      product_id: product.id
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || adjustmentData.quantity <= 0) return;

    setIsLoading(true);
    try {
      if (window.electronAPI) {
        const newQuantity = adjustmentData.adjustment_type === 'increase'
          ? selectedProduct.stock_quantity + adjustmentData.quantity
          : selectedProduct.stock_quantity - adjustmentData.quantity;

        // Update product stock
        await window.electronAPI.query(
          'UPDATE products SET stock_quantity = ? WHERE id = ?',
          [Math.max(0, newQuantity), selectedProduct.id]
        );

        // Record stock movement
        await window.electronAPI.query(`
          INSERT INTO stock_movements (product_id, movement_type, quantity, reference_type, notes)
          VALUES (?, ?, ?, ?, ?)
        `, [
          selectedProduct.id,
          adjustmentData.adjustment_type === 'increase' ? 'in' : 'out',
          adjustmentData.quantity,
          'adjustment',
          `${adjustmentData.reason}: ${adjustmentData.notes}`
        ]);

        alert('Stock adjustment completed successfully!');
        setSelectedProduct(null);
        setAdjustmentData({
          product_id: 0,
          adjustment_type: 'increase',
          quantity: 0,
          reason: '',
          notes: ''
        });
        loadProducts();
      }
    } catch (error) {
      console.error('Error adjusting stock:', error);
      alert('Failed to adjust stock');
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
            <h1 className="text-3xl font-bold text-gray-900">Adjust Stock</h1>
            <p className="text-gray-600 mt-1">Increase or decrease product stock levels</p>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Product Selection */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center mb-4">
              <Search className="text-blue-600 mr-2" size={24} />
              <h2 className="text-xl font-semibold text-gray-900">Select Product</h2>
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
                  onClick={() => handleProductSelect(product)}
                  className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                    selectedProduct?.id === product.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900">{product.name}</h3>
                      <p className="text-sm text-gray-600">{product.barcode}</p>
                      <p className="text-sm text-gray-500">{product.category_name || 'Uncategorized'}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">
                        {product.stock_quantity} {product.unit_of_measure}
                      </p>
                      <p className="text-sm text-gray-500">Current Stock</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Stock Adjustment Form */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center mb-4">
              <Settings className="text-green-600 mr-2" size={24} />
              <h2 className="text-xl font-semibold text-gray-900">Stock Adjustment</h2>
            </div>

            {selectedProduct ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-blue-900">{selectedProduct.name}</h3>
                  <p className="text-blue-700">Current Stock: {selectedProduct.stock_quantity} {selectedProduct.unit_of_measure}</p>
                  <p className="text-sm text-blue-600">Barcode: {selectedProduct.barcode}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Adjustment Type
                  </label>
                  <div className="flex space-x-4">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        value="increase"
                        checked={adjustmentData.adjustment_type === 'increase'}
                        onChange={(e) => setAdjustmentData({...adjustmentData, adjustment_type: e.target.value as 'increase' | 'decrease'})}
                        className="mr-2"
                      />
                      <Plus className="text-green-600 mr-1" size={16} />
                      Increase Stock
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        value="decrease"
                        checked={adjustmentData.adjustment_type === 'decrease'}
                        onChange={(e) => setAdjustmentData({...adjustmentData, adjustment_type: e.target.value as 'increase' | 'decrease'})}
                        className="mr-2"
                      />
                      <Minus className="text-red-600 mr-1" size={16} />
                      Decrease Stock
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Quantity to Adjust
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={adjustmentData.quantity}
                    onChange={(e) => setAdjustmentData({...adjustmentData, quantity: parseInt(e.target.value) || 0})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter quantity"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Reason for Adjustment
                  </label>
                  <select
                    value={adjustmentData.reason}
                    onChange={(e) => setAdjustmentData({...adjustmentData, reason: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">Select Reason</option>
                    <option value="Physical Count">Physical Count Adjustment</option>
                    <option value="Damaged Goods">Damaged Goods</option>
                    <option value="Expired Items">Expired Items</option>
                    <option value="Theft/Loss">Theft/Loss</option>
                    <option value="Supplier Error">Supplier Error</option>
                    <option value="System Error">System Error Correction</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Notes
                  </label>
                  <textarea
                    value={adjustmentData.notes}
                    onChange={(e) => setAdjustmentData({...adjustmentData, notes: e.target.value})}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Additional notes about this adjustment"
                  />
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Adjustment Preview</h4>
                  <div className="text-sm space-y-1">
                    <div className="flex justify-between">
                      <span>Current Stock:</span>
                      <span>{selectedProduct.stock_quantity} {selectedProduct.unit_of_measure}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Adjustment:</span>
                      <span className={adjustmentData.adjustment_type === 'increase' ? 'text-green-600' : 'text-red-600'}>
                        {adjustmentData.adjustment_type === 'increase' ? '+' : '-'}{adjustmentData.quantity} {selectedProduct.unit_of_measure}
                      </span>
                    </div>
                    <div className="flex justify-between font-semibold border-t pt-2">
                      <span>New Stock:</span>
                      <span>
                        {adjustmentData.adjustment_type === 'increase'
                          ? selectedProduct.stock_quantity + adjustmentData.quantity
                          : Math.max(0, selectedProduct.stock_quantity - adjustmentData.quantity)
                        } {selectedProduct.unit_of_measure}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || adjustmentData.quantity <= 0 || !adjustmentData.reason}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                >
                  {isLoading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : (
                    <>
                      <Save size={20} className="mr-2" />
                      Apply Adjustment
                    </>
                  )}
                </button>
              </form>
            ) : (
              <div className="text-center py-12">
                <Package className="mx-auto text-gray-400 mb-4" size={48} />
                <p className="text-gray-500">Select a product to adjust its stock</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdjustStock;