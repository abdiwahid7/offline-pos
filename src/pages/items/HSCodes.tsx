import React, { useState, useEffect } from "react";
import {
  Barcode,
  Search,
  Plus,
  Edit,
  Trash2,
  ArrowLeft,
  Package,
} from "lucide-react";
import { Link } from "react-router-dom";

interface HSCode {
  id: number;
  code: string;
  description: string;
  product_count: number;
}

interface Product {
  id: number;
  name: string;
  barcode: string;
  hs_code: string;
  category_name: string;
}

const HSCodes: React.FC = () => {
  const [assigningProduct, setAssigningProduct] = useState<Product | null>(null);
  const [selectedHSCode, setSelectedHSCode] = useState<string>("");
  const [hsCodes, setHsCodes] = useState<HSCode[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCode, setEditingCode] = useState<HSCode | null>(null);
  const [activeTab, setActiveTab] = useState("codes");
  const [isLoading, setIsLoading] = useState(true);
  const [formData, setFormData] = useState({
    code: "",
    description: "",
  });

  useEffect(() => {
    loadHSCodes();
    loadProducts();
  }, []);

  const loadHSCodes = async () => {
    setIsLoading(true);
    try {
      if (window.electronAPI) {
        const codes = await window.electronAPI.query(
          "SELECT * FROM hs_codes ORDER BY code"
        );
        setHsCodes(codes);
      }
    } catch (error) {
      console.error("Error loading HS codes:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadProducts = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(`
          SELECT p.*, c.name as category_name
          FROM products p
          LEFT JOIN categories c ON p.category_id = c.id
          ORDER BY p.name
        `);
        setProducts(result || []);
      }
    } catch (error) {
      console.error("Error loading products:", error);
    }
  };

  const handleAssignHSCode = async () => {
    if (!assigningProduct || !selectedHSCode) return;
    console.log('[AssignHSCode] Attempt:', assigningProduct, selectedHSCode);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(
          "UPDATE products SET hs_code = ? WHERE id = ?",
          [selectedHSCode, assigningProduct.id]
        );
        console.log('[AssignHSCode] DB result:', result);
        setAssigningProduct(null);
        setSelectedHSCode("");
        loadProducts();
        alert("HS Code assigned successfully!");
      }
    } catch (error) {
      console.error('[AssignHSCode] Error:', error);
      alert("Failed to assign HS Code");
    }
  };

  const filteredHSCodes = hsCodes.filter(
    (code) =>
      code.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      code.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.barcode.includes(searchTerm) ||
      (product.hs_code && product.hs_code.includes(searchTerm))
  );

  const handleSaveHSCode = async (data: {
    code: string;
    description: string;
  }) => {
    try {
      if (window.electronAPI) {
        if (editingCode) {
          await window.electronAPI.query(
            "UPDATE hs_codes SET code = ?, description = ? WHERE id = ?",
            [data.code, data.description, editingCode.id]
          );
        } else {
          await window.electronAPI.query(
            "INSERT INTO hs_codes (code, description) VALUES (?, ?)",
            [data.code, data.description]
          );
        }
        setShowAddModal(false);
        setEditingCode(null);
        setFormData({ code: "", description: "" });
        loadHSCodes();
        alert("HS Code saved successfully!");
      }
    } catch (error) {
      console.error("Error saving HS code:", error);
      alert("Failed to save HS code");
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this HS code?")) {
      try {
        if (window.electronAPI) {
          await window.electronAPI.query("DELETE FROM hs_codes WHERE id = ?", [
            id,
          ]);
          loadHSCodes();
          alert("HS Code deleted successfully!");
        }
      } catch (error) {
        console.error("Error deleting HS code:", error);
        alert("Failed to delete HS code");
      }
    }
  };

  const HSCodeForm = ({
    code,
    onSave,
    onCancel,
  }: {
    code?: HSCode;
    onSave: (data: { code: string; description: string }) => void;
    onCancel: () => void;
  }) => {
    const [localFormData, setLocalFormData] = useState({
      code: code?.code || "",
      description: code?.description || "",
    });

    const handleLocalSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      onSave(localFormData);
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md">
          <h2 className="text-xl font-semibold mb-4">
            {code ? "Edit HS Code" : "Add New HS Code"}
          </h2>

          <form onSubmit={handleLocalSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                HS Code
              </label>
              <input
                type="text"
                value={localFormData.code}
                onChange={(e) =>
                  setLocalFormData({ ...localFormData, code: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="e.g., 8517.12.00"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={localFormData.description}
                onChange={(e) =>
                  setLocalFormData({
                    ...localFormData,
                    description: e.target.value,
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={3}
                placeholder="Enter HS code description"
                required
              />
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="submit"
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
              >
                {code ? "Update" : "Add"} HS Code
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <Link
              to="/"
              className="mr-4 p-2 hover:bg-gray-200 rounded-lg transition-colors"
            >
              <ArrowLeft size={20} />
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">HS Codes</h1>
              <p className="text-gray-600 mt-1">
                Harmonized System codes for international trade
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
          >
            <Plus className="mr-2" size={20} />
            Add HS Code
          </button>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 mb-4">
          <button
            onClick={() => setActiveTab("codes")}
            className={`px-4 py-2 rounded-lg transition-colors ${
              activeTab === "codes"
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            HS Codes ({hsCodes.length})
          </button>
          <button
            onClick={() => setActiveTab("products")}
            className={`px-4 py-2 rounded-lg transition-colors ${
              activeTab === "products"
                ? "bg-green-600 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            Products with HS Codes ({products.filter((p) => p.hs_code).length})
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
            size={20}
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={
              activeTab === "codes"
                ? "Search HS codes..."
                : "Search products..."
            }
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Content based on active tab */}
      {activeTab === "codes" && (
        <div className="bg-white rounded-lg shadow">
          {isLoading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-600 mt-2">Loading HS codes...</p>
            </div>
          ) : filteredHSCodes.length === 0 ? (
            <div className="p-8 text-center">
              <Barcode className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-500 mb-4">No HS codes found</p>
              <button
                onClick={() => setShowAddModal(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center"
              >
                <Plus className="mr-2" size={20} />
                Add First HS Code
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      HS Code
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Products Using
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredHSCodes.map((hsCode) => (
                    <tr key={hsCode.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Barcode className="text-blue-600 mr-3" size={20} />
                          <div className="text-sm font-medium text-gray-900 font-mono">
                            {hsCode.code}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {hsCode.description}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                          {hsCode.product_count} products
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => setEditingCode(hsCode)}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => handleDelete(hsCode.id)}
                            className="text-red-600 hover:text-red-900"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "products" && (
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center">
              <Package className="text-green-600 mr-2" size={24} />
              <h2 className="text-xl font-semibold text-gray-900">
                Products with HS Codes
              </h2>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="p-8 text-center">
              <Package className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-500">No products with HS codes found</p>
              <p className="text-sm text-gray-400">
                Assign HS codes to products for international trade compliance
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      HS Code
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Package className="text-blue-600 mr-3" size={20} />
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {product.name}
                            </div>
                            <div className="text-sm text-gray-500">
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
                        <span className="text-sm font-mono text-gray-900">
                          {product.hs_code || "Not assigned"}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          className="text-blue-600 hover:text-blue-900"
                          onClick={() => {
                            setAssigningProduct(product);
                            setSelectedHSCode(product.hs_code || "");
                          }}
                        >
                          Assign HS Code
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {showAddModal && (
        <HSCodeForm
          onSave={handleSaveHSCode}
          onCancel={() => setShowAddModal(false)}
        />
      )}

      {editingCode && (
        <HSCodeForm
          code={editingCode}
          onSave={handleSaveHSCode}
          onCancel={() => setEditingCode(null)}
        />
      )}

      {/* Information Panel */}
      <div className="mt-6 bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          About HS Codes
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-gray-600">
          <div>
            <h4 className="font-medium text-gray-900 mb-2">
              What are HS Codes?
            </h4>
            <ul className="space-y-1">
              <li>• Harmonized System codes for international trade</li>
              <li>• Used for customs declarations and tariff classification</li>
              <li>• Required for import/export documentation</li>
              <li>• Standardized globally by the World Customs Organization</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Code Structure:</h4>
            <ul className="space-y-1">
              <li>• First 2 digits: Chapter (product category)</li>
              <li>• Next 2 digits: Heading (product group)</li>
              <li>• Next 2 digits: Subheading (specific product)</li>
              <li>• Additional digits: Country-specific classifications</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HSCodes;
