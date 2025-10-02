import React, { useState, useEffect } from "react";
import { RotateCcw, ArrowLeft, Search, Plus, Save } from "lucide-react";
import { Link } from "react-router-dom";

interface Product {
  id: number;
  barcode: string;
  name: string;
  stock_quantity: number;
  unit_of_measure: string;
  category_name: string;
  selling_price: number;
}

interface TransformationItem {
  source_product_id: number;
  source_product_name: string;
  source_quantity: number;
  target_product_id: number;
  target_product_name: string;
  target_quantity: number;
}

const TransformStock: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [transformations, setTransformations] = useState<TransformationItem[]>(
    []
  );
  const [selectedSourceProduct, setSelectedSourceProduct] =
    useState<Product | null>(null);
  const [selectedTargetProduct, setSelectedTargetProduct] =
    useState<Product | null>(null);
  const [sourceQuantity, setSourceQuantity] = useState(0);
  const [targetQuantity, setTargetQuantity] = useState(0);
  const [notes, setNotes] = useState("");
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
          WHERE p.stock_quantity > 0
          ORDER BY p.name
        `);
        setProducts(result);
      }
    } catch (error) {
      console.error("Error loading products:", error);
    }
  };

  const filteredProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.barcode.includes(searchTerm)
  );

  const addTransformation = () => {
    if (
      !selectedSourceProduct ||
      !selectedTargetProduct ||
      sourceQuantity <= 0 ||
      targetQuantity <= 0
    ) {
      alert("Please select both products and enter valid quantities");
      return;
    }

    if (sourceQuantity > selectedSourceProduct.stock_quantity) {
      alert("Source quantity cannot exceed available stock");
      return;
    }

    const transformation: TransformationItem = {
      source_product_id: selectedSourceProduct.id,
      source_product_name: selectedSourceProduct.name,
      source_quantity: sourceQuantity,
      target_product_id: selectedTargetProduct.id,
      target_product_name: selectedTargetProduct.name,
      target_quantity: targetQuantity,
    };

    setTransformations([...transformations, transformation]);
    setSelectedSourceProduct(null);
    setSelectedTargetProduct(null);
    setSourceQuantity(0);
    setTargetQuantity(0);
  };

  const removeTransformation = (index: number) => {
    setTransformations(transformations.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (transformations.length === 0) return;

    setIsLoading(true);
    try {
      if (window.electronAPI) {
        for (const transformation of transformations) {
          // Decrease source product stock
          await window.electronAPI.query(
            "UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?",
            [transformation.source_quantity, transformation.source_product_id]
          );

          // Increase target product stock
          await window.electronAPI.query(
            "UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?",
            [transformation.target_quantity, transformation.target_product_id]
          );

          // Record stock movements for source (out)
          await window.electronAPI.query(
            `
            INSERT INTO stock_movements (product_id, movement_type, quantity, reference_type, notes)
            VALUES (?, 'out', ?, 'transformation', ?)
          `,
            [
              transformation.source_product_id,
              transformation.source_quantity,
              `Transformed to ${transformation.target_product_name}: ${notes}`,
            ]
          );

          // Record stock movements for target (in)
          await window.electronAPI.query(
            `
            INSERT INTO stock_movements (product_id, movement_type, quantity, reference_type, notes)
            VALUES (?, 'in', ?, 'transformation', ?)
          `,
            [
              transformation.target_product_id,
              transformation.target_quantity,
              `Transformed from ${transformation.source_product_name}: ${notes}`,
            ]
          );
        }

        alert("Stock transformation completed successfully!");
        setTransformations([]);
        setNotes("");
        loadProducts();
      }
    } catch (error) {
      console.error("Error completing transformation:", error);
      alert("Failed to complete stock transformation");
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
              Transform Stock
            </h1>
            <p className="text-gray-600 mt-1">
              Convert one product into another product
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Product Selection */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center mb-4">
              <Search className="text-blue-600 mr-2" size={24} />
              <h2 className="text-xl font-semibold text-gray-900">
                Select Products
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
                placeholder="Search products..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="max-h-96 overflow-y-auto space-y-2">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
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
                      <p className="font-semibold text-gray-900">
                        KSH{product.selling_price.toFixed(2)}
                      </p>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => setSelectedSourceProduct(product)}
                      className="flex-1 bg-red-100 text-red-700 px-2 py-1 rounded text-sm hover:bg-red-200 transition-colors"
                    >
                      Use as Source
                    </button>
                    <button
                      onClick={() => setSelectedTargetProduct(product)}
                      className="flex-1 bg-green-100 text-green-700 px-2 py-1 rounded text-sm hover:bg-green-200 transition-colors"
                    >
                      Use as Target
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Transformation Setup */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center mb-4">
              <RotateCcw className="text-purple-600 mr-2" size={24} />
              <h2 className="text-xl font-semibold text-gray-900">
                Setup Transformation
              </h2>
            </div>

            <div className="space-y-4">
              {/* Source Product */}
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <h3 className="font-semibold text-red-800 mb-2">
                  Source Product (From)
                </h3>
                {selectedSourceProduct ? (
                  <div>
                    <p className="font-medium text-gray-900">
                      {selectedSourceProduct.name}
                    </p>
                    <p className="text-sm text-gray-600">
                      Available: {selectedSourceProduct.stock_quantity}{" "}
                      {selectedSourceProduct.unit_of_measure}
                    </p>
                    <div className="mt-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Quantity to Transform
                      </label>
                      <input
                        type="number"
                        min="1"
                        max={selectedSourceProduct.stock_quantity}
                        value={sourceQuantity}
                        onChange={(e) =>
                          setSourceQuantity(parseInt(e.target.value) || 0)
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-red-600">Select a source product</p>
                )}
              </div>

              {/* Target Product */}
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <h3 className="font-semibold text-green-800 mb-2">
                  Target Product (To)
                </h3>
                {selectedTargetProduct ? (
                  <div>
                    <p className="font-medium text-gray-900">
                      {selectedTargetProduct.name}
                    </p>
                    <p className="text-sm text-gray-600">
                      Current: {selectedTargetProduct.stock_quantity}{" "}
                      {selectedTargetProduct.unit_of_measure}
                    </p>
                    <div className="mt-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Quantity to Receive
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={targetQuantity}
                        onChange={(e) =>
                          setTargetQuantity(parseInt(e.target.value) || 0)
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-green-600">Select a target product</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Transformation Notes
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter transformation details..."
                />
              </div>

              <button
                onClick={addTransformation}
                disabled={
                  !selectedSourceProduct ||
                  !selectedTargetProduct ||
                  sourceQuantity <= 0 ||
                  targetQuantity <= 0
                }
                className="w-full bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
              >
                <Plus size={20} className="mr-2" />
                Add Transformation
              </button>
            </div>
          </div>

          {/* Transformation Queue */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">
                Transformation Queue
              </h2>
              {transformations.length > 0 && (
                <button
                  onClick={() => setTransformations([])}
                  className="text-red-600 hover:text-red-800 text-sm"
                >
                  Clear All
                </button>
              )}
            </div>

            {transformations.length === 0 ? (
              <div className="text-center py-12">
                <RotateCcw className="mx-auto text-gray-400 mb-4" size={48} />
                <p className="text-gray-500">No transformations queued</p>
                <p className="text-sm text-gray-400">
                  Add transformations to process
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {transformations.map((transformation, index) => (
                  <div
                    key={index}
                    className="border border-gray-200 rounded-lg p-3"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium text-gray-900">
                        Transformation #{index + 1}
                      </h3>
                      <button
                        onClick={() => removeTransformation(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        ×
                      </button>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center">
                        <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                        <span className="text-gray-600">From:</span>
                        <span className="ml-1 font-medium">
                          {transformation.source_product_name}
                        </span>
                        <span className="ml-2 text-red-600">
                          -{transformation.source_quantity}
                        </span>
                      </div>
                      <div className="flex items-center">
                        <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                        <span className="text-gray-600">To:</span>
                        <span className="ml-1 font-medium">
                          {transformation.target_product_name}
                        </span>
                        <span className="ml-2 text-green-600">
                          +{transformation.target_quantity}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}

                <form onSubmit={handleSubmit} className="pt-4">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                  >
                    {isLoading ? (
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    ) : (
                      <>
                        <Save size={20} className="mr-2" />
                        Process All Transformations
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Transformation Summary */}
        {transformations.length > 0 && (
          <div className="mt-6 bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Transformation Summary
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              <div className="bg-purple-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">
                  {transformations.length}
                </div>
                <div className="text-sm text-gray-600">Transformations</div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-red-600">
                  {transformations.reduce(
                    (sum, t) => sum + t.source_quantity,
                    0
                  )}
                </div>
                <div className="text-sm text-gray-600">Items to Remove</div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {transformations.reduce(
                    (sum, t) => sum + t.target_quantity,
                    0
                  )}
                </div>
                <div className="text-sm text-gray-600">Items to Add</div>
              </div>
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="mt-6 bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            How to Transform Stock
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-gray-600">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Steps:</h4>
              <ol className="space-y-1 list-decimal list-inside">
                <li>
                  Search and select source product (what you're converting from)
                </li>
                <li>Enter quantity to transform from source</li>
                <li>
                  Search and select target product (what you're converting to)
                </li>
                <li>Enter quantity to receive in target</li>
                <li>Add transformation to queue</li>
                <li>Repeat for multiple transformations</li>
                <li>Process all transformations</li>
              </ol>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Examples:</h4>
              <ul className="space-y-1">
                <li>• Raw materials → Finished products</li>
                <li>• Bulk items → Individual units</li>
                <li>• Damaged goods → Refurbished items</li>
                <li>• Product variants → Different sizes/colors</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TransformStock;
