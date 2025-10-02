// ...REBUILT CODE...
import React, { useState, useEffect } from "react";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Package,
  AlertTriangle,
} from "lucide-react";

interface Product {
  id: number;
  barcode: string;
  name: string;
  description: string;
  category_id: number;
  supplier_id?: number;
  buying_price: number;
  selling_price: number;
  stock_quantity: number;
  min_stock_level: number;
  unit_of_measure: string;
  hs_code?: string;
  category_name?: string;
  supplier_name?: string;
}

interface Category {
  id: number;
  name: string;
  description: string;
}

type ProductFormData = {
  barcode: string;
  name: string;
  description: string;
  category_id: number | string;
  supplier_id: number | string;
  buying_price: number | string;
  selling_price: number | string;
  stock_quantity: number | string;
  min_stock_level: number | string;
  unit_of_measure: string;
  hs_code?: string;
};

const Products: React.FC = () => {
  // Edit category modal state
  // Category modal state
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);
    const [editCategoryData, setEditCategoryData] = useState({
      name: "",
      description: "",
    });
    const [editCategoryLoading, setEditCategoryLoading] = useState(false);
     const [products, setProducts] = useState<Product[]>([]);
     // Restore category modal state variables
     const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
     const [newCategory, setNewCategory] = useState({ name: "", description: "" });
     const [categoryLoading, setCategoryLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [activeTab, setActiveTab] = useState("products");
  const [suppliers, setSuppliers] = useState<Array<Record<string, unknown>>>(
    []
  );

  useEffect(() => {
    loadProducts();
    loadCategories();
    loadSuppliers();
  }, []);

  const loadSuppliers = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.query(
          "SELECT * FROM suppliers ORDER BY name"
        );
        setSuppliers(result || []);
      }
    } catch (error) {
      setSuppliers([]);
      console.error("Error loading suppliers:", error);
    }
  };

  const loadProducts = async () => {
    try {
      if (window.electronAPI) {
        const productList = await window.electronAPI.query(`
          SELECT p.*, c.name as category_name, s.name as supplier_name
          FROM products p
          LEFT JOIN categories c ON p.category_id = c.id
          LEFT JOIN suppliers s ON p.supplier_id = s.id
          ORDER BY p.name
        `);
        setProducts(productList);
      }
    } catch (error) {
      console.error("Error loading products:", error);
    }
  };

  const handleDeleteProduct = async (productId: number) => {
    if (!window.electronAPI) return;
    try {
      // Check for references in purchases, goods_receipts, and sales
      const [purchaseCount, receiptCount, salesCount] = await Promise.all([
        window.electronAPI.query(
          "SELECT COUNT(*) as count FROM purchases WHERE product_id = ?",
          [productId]
        ),
        window.electronAPI.query(
          "SELECT COUNT(*) as count FROM goods_receipts WHERE product_id = ?",
          [productId]
        ),
        window.electronAPI.query(
          "SELECT COUNT(*) as count FROM sales WHERE product_id = ?",
          [productId]
        ),
      ]);
      if (
        purchaseCount[0].count > 0 ||
        receiptCount[0].count > 0 ||
        salesCount[0].count > 0
      ) {
        alert(
          "Cannot delete product: This product is still referenced by purchases, receipts, or sales. Please reassign or remove those records first."
        );
        return;
      }
      await window.electronAPI.query("DELETE FROM products WHERE id = ?", [
        productId,
      ]);
      loadProducts();
    } catch (error) {
      alert("Failed to delete product.");
      console.error("Delete error:", error);
    }
  };

  // Removed unused handleUpdateProduct

  const loadCategories = async () => {
    try {
      if (window.electronAPI) {
        const categoryList = await window.electronAPI.query(
          "SELECT * FROM categories ORDER BY name"
        );
        setCategories(categoryList);
      }
    } catch (error) {
      console.error("Error loading categories:", error);
    }
  };

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.barcode.includes(searchTerm);
    const matchesCategory =
      selectedCategory === null || product.category_id === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const lowStockProducts = products.filter(
    (p) => p.stock_quantity <= p.min_stock_level
  );

  // --- Product Form ---

  const ProductForm = ({
    product,
    onSave,
    onCancel,
  }: {
    product?: Product;
    onSave: (data: ProductFormData) => void;
    onCancel: () => void;
  }) => {
    const [formData, setFormData] = useState<ProductFormData>({
      barcode: product?.barcode || "",
      name: product?.name || "",
      description: product?.description || "",
      category_id: product?.category_id || "",
      supplier_id: (product as { supplier_id?: string })?.supplier_id || "",
      buying_price: product?.buying_price || "",
      selling_price: product?.selling_price || "",
      stock_quantity: product?.stock_quantity || "",
      min_stock_level: product?.min_stock_level || "",
      unit_of_measure: product?.unit_of_measure || "pcs",
      hs_code: product?.hs_code || "",
    });

    // HS Code search state for this form
    const [localHsResults, setLocalHsResults] = useState<
      { code: string; description: string }[]
    >([]);
    const [localHsLoading, setLocalHsLoading] = useState(false);

    const handleHSLookup = async () => {
      setLocalHsLoading(true);
      // TODO: Integrate real API call here
      setLocalHsResults([]);
      setLocalHsLoading(false);
    };

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      onSave(formData);
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
          <h2 className="text-xl font-semibold mb-4">
            {product ? "Edit Product" : "Add New Product"}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Barcode
                </label>
                <input
                  type="text"
                  value={formData.barcode || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, barcode: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  value={formData.name || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  HS Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formData.hs_code || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, hs_code: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter or search HS Code"
                  />
                  <button
                    type="button"
                    className="bg-blue-500 text-white px-2 py-1 rounded"
                    onClick={() => handleHSLookup()}
                  >
                    Search
                  </button>
                  {formData.hs_code && (
                    <button
                      type="button"
                      className="bg-red-500 text-white px-2 py-1 rounded"
                      title="Clear HS Code"
                      onClick={() => setFormData({ ...formData, hs_code: "" })}
                    >
                      ×
                    </button>
                  )}
                </div>
                {localHsLoading && (
                  <div className="text-xs text-gray-400 mt-1">Searching...</div>
                )}
                {localHsResults.length > 0 && (
                  <div className="border rounded bg-gray-50 mt-1 max-h-32 overflow-y-auto">
                    {localHsResults.map((item) => (
                      <div
                        key={item.code}
                        className="px-2 py-1 hover:bg-blue-100 cursor-pointer text-xs"
                        onClick={() =>
                          setFormData({ ...formData, hs_code: item.code })
                        }
                      >
                        <span className="font-mono">{item.code}</span> -{" "}
                        {item.description}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={formData.description || ""}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                value={formData.category_id || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    category_id: e.target.value ? parseInt(e.target.value) : "",
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select Category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Supplier
              </label>
              <select
                value={formData.supplier_id?.toString() || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    supplier_id: e.target.value,
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select Supplier</option>
                {suppliers && suppliers.length > 0 ? (
                  suppliers.map((supplier) => (
                    <option
                      key={supplier.id as string | number}
                      value={String(supplier.id)}
                    >
                      {String(supplier.name)}
                    </option>
                  ))
                ) : (
                  <option value="" disabled>
                    No suppliers found
                  </option>
                )}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Buying Price
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={
                    formData.buying_price === "" ||
                    isNaN(Number(formData.buying_price))
                      ? ""
                      : formData.buying_price
                  }
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      buying_price:
                        e.target.value === "" ? "" : parseFloat(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Selling Price
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={
                    formData.selling_price === "" ||
                    isNaN(Number(formData.selling_price))
                      ? ""
                      : formData.selling_price
                  }
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      selling_price:
                        e.target.value === "" ? "" : parseFloat(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Stock Quantity
                </label>
                <input
                  type="number"
                  value={
                    formData.stock_quantity === "" ||
                    isNaN(Number(formData.stock_quantity))
                      ? ""
                      : formData.stock_quantity
                  }
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      stock_quantity:
                        e.target.value === "" ? "" : parseInt(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Min Stock Level
                </label>
                <input
                  type="number"
                  value={
                    formData.min_stock_level === "" ||
                    isNaN(Number(formData.min_stock_level))
                      ? ""
                      : formData.min_stock_level
                  }
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      min_stock_level:
                        e.target.value === "" ? "" : parseInt(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Unit of Measure
              </label>
              <select
                value={formData.unit_of_measure || ""}
                onChange={(e) =>
                  setFormData({ ...formData, unit_of_measure: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="pcs">Pieces</option>
                <option value="kg">Kilograms</option>
                <option value="lbs">Pounds</option>
                <option value="liters">Liters</option>
                <option value="boxes">Boxes</option>
              </select>
            </div>
            <div className="flex space-x-3 pt-4">
              <button
                type="submit"
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
              >
                {product ? "Update" : "Add"} Product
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
          <h1 className="text-3xl font-bold text-gray-900">Products</h1>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
          >
            <Plus className="mr-2" size={20} />
            Add Product
          </button>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 mb-4">
          <button
            onClick={() => setActiveTab("products")}
            className={`px-4 py-2 rounded-lg transition-colors ${
              activeTab === "products"
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            All Products ({products.length})
          </button>
          <button
            onClick={() => setActiveTab("low-stock")}
            className={`px-4 py-2 rounded-lg transition-colors flex items-center ${
              activeTab === "low-stock"
                ? "bg-red-600 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            <AlertTriangle className="mr-1" size={16} />
            Low Stock ({lowStockProducts.length})
          </button>
          <button
            onClick={() => setActiveTab("categories")}
            className={`px-4 py-2 rounded-lg transition-colors ${
              activeTab === "categories"
                ? "bg-green-600 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            Categories ({categories.length})
          </button>
        </div>

        {/* Search and Filters */}
        {activeTab === "products" && (
          <div className="flex space-x-4">
            <div className="flex-1 relative">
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
            <select
              value={selectedCategory || ""}
              onChange={(e) =>
                setSelectedCategory(
                  e.target.value ? parseInt(e.target.value) : null
                )
              }
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Content based on active tab */}
      {activeTab === "products" && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Product
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Barcode
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    HS Code
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Supplier
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Price
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Stock
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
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
                        <Package className="text-gray-400 mr-3" size={20} />
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {product.name}
                          </div>
                          <div className="text-sm text-gray-500">
                            {product.description}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {product.barcode}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {product.hs_code || "-"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {product.supplier_name || "-"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        KSH {product.selling_price.toFixed(2)}
                      </div>
                      <div className="text-sm text-gray-500">
                        Cost: KSH {product.buying_price.toFixed(2)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {product.stock_quantity} {product.unit_of_measure}
                      </div>
                      <div className="text-sm text-gray-500">
                        Min: {product.min_stock_level}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          product.stock_quantity === 0
                            ? "bg-gray-300 text-gray-800"
                            : product.stock_quantity <= product.min_stock_level
                            ? "bg-red-100 text-red-800"
                            : product.stock_quantity <=
                              product.min_stock_level * 2
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-green-100 text-green-800"
                        }`}
                      >
                        {product.stock_quantity === 0
                          ? "Out of Stock"
                          : product.stock_quantity <= product.min_stock_level
                          ? "Low Stock"
                          : product.stock_quantity <=
                            product.min_stock_level * 2
                          ? "Medium Stock"
                          : "In Stock"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => setEditingProduct(product)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => {
                            if (
                              confirm(
                                "Are you sure you want to delete this product?"
                              )
                            ) {
                              handleDeleteProduct(product.id);
                            }
                          }}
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
        </div>
      )}

      {activeTab === "low-stock" && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center mb-4">
            <AlertTriangle className="text-red-500 mr-2" size={24} />
            <h2 className="text-lg font-semibold text-gray-900">
              Low Stock Alert
            </h2>
          </div>

          {lowStockProducts.length === 0 ? (
            <div className="text-center py-8">
              <Package size={48} className="mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">
                No products are currently low on stock.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {lowStockProducts.map((product) => (
                <div
                  key={product.id}
                  className="border border-red-200 rounded-lg p-4 bg-red-50"
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {product.name}
                      </h3>
                      <p className="text-sm text-gray-600">
                        Current stock: {product.stock_quantity}{" "}
                        {product.unit_of_measure}
                      </p>
                      <p className="text-sm text-red-600">
                        Minimum required: {product.min_stock_level}{" "}
                        {product.unit_of_measure}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "categories" && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">
              Product Categories
            </h2>
            <button
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center"
              onClick={() => setShowAddCategoryModal(true)}
            >
              <Plus className="mr-2" size={20} />
              Add Category
            </button>
            {/* Add Category Modal */}
            {showAddCategoryModal && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white rounded-lg p-6 w-full max-w-md">
                  <h2 className="text-xl font-semibold mb-4">Add Category</h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setCategoryLoading(true);
                      try {
                        if (window.electronAPI) {
                          await window.electronAPI.query(
                            "INSERT INTO categories (name, description) VALUES (?, ?)",
                            [newCategory.name, newCategory.description]
                          );
                          setShowAddCategoryModal(false);
                          setNewCategory({ name: "", description: "" });
                          loadCategories();
                        }
                      } catch {
                        alert("Failed to add category.");
                      } finally {
                        setCategoryLoading(false);
                      }
                    }}
                    className="space-y-4"
                  >
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Name
                      </label>
                      <input
                        type="text"
                        value={newCategory.name}
                        onChange={(e) =>
                          setNewCategory({
                            ...newCategory,
                            name: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description
                      </label>
                      <textarea
                        value={newCategory.description}
                        onChange={(e) =>
                          setNewCategory({
                            ...newCategory,
                            description: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                    <div className="flex space-x-3 pt-2">
                      <button
                        type="submit"
                        className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors"
                        disabled={categoryLoading}
                      >
                        {categoryLoading ? "Adding..." : "Add Category"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAddCategoryModal(false)}
                        className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 transition-colors"
                        disabled={categoryLoading}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>

          <div className="grid gap-4">
            {categories.map((category) => (
              <div key={category.id} className="border rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-medium text-gray-900">
                      {category.name}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {category.description}
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      className="text-blue-600 hover:text-blue-900"
                      onClick={() => {
                        setEditingCategory(category);
                        setEditCategoryData({
                          name: category.name,
                          description: category.description,
                        });
                      }}
                    >
                      <Edit size={16} />
                    </button>
                    {/* Edit Category Modal */}
                    {editingCategory && (
                      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-lg p-6 w-full max-w-md">
                          <h2 className="text-xl font-semibold mb-4">
                            Edit Category
                          </h2>
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              setEditCategoryLoading(true);
                              try {
                                if (window.electronAPI) {
                                  await window.electronAPI.query(
                                    "UPDATE categories SET name = ?, description = ? WHERE id = ?",
                                    [
                                      editCategoryData.name,
                                      editCategoryData.description,
                                      editingCategory.id,
                                    ]
                                  );
                                  setEditingCategory(null);
                                  setEditCategoryData({
                                    name: "",
                                    description: "",
                                  });
                                  loadCategories();
                                }
                              } catch {
                                alert("Failed to update category.");
                              } finally {
                                setEditCategoryLoading(false);
                              }
                            }}
                            className="space-y-4"
                          >
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                Name
                              </label>
                              <input
                                type="text"
                                value={editCategoryData.name}
                                onChange={(e) =>
                                  setEditCategoryData({
                                    ...editCategoryData,
                                    name: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                Description
                              </label>
                              <textarea
                                value={editCategoryData.description}
                                onChange={(e) =>
                                  setEditCategoryData({
                                    ...editCategoryData,
                                    description: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              />
                            </div>
                            <div className="flex space-x-3 pt-2">
                              <button
                                type="submit"
                                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
                                disabled={editCategoryLoading}
                              >
                                {editCategoryLoading
                                  ? "Saving..."
                                  : "Save Changes"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingCategory(null)}
                                className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 transition-colors"
                                disabled={editCategoryLoading}
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        </div>
                      </div>
                    )}
                    <button
                      className="text-red-600 hover:text-red-900"
                      onClick={async () => {
                        if (
                          window.confirm(
                            "Are you sure you want to delete this category?"
                          )
                        ) {
                          try {
                            if (window.electronAPI) {
                              await window.electronAPI.query(
                                "DELETE FROM categories WHERE id = ?",
                                [category.id]
                              );
                              loadCategories();
                            }
                          } catch {
                            alert("Failed to delete category.");
                          }
                        }
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modals */}
      {showAddModal && (
        <ProductForm
          onSave={async (data) => {
            if (window.electronAPI) {
              try {
                await window.electronAPI.query(
                  `INSERT INTO products (barcode, name, description, category_id, supplier_id, buying_price, selling_price, stock_quantity, min_stock_level, unit_of_measure, hs_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                  [
                    data.barcode,
                    data.name,
                    data.description,
                    data.category_id,
                    data.supplier_id,
                    data.buying_price,
                    data.selling_price,
                    data.stock_quantity,
                    data.min_stock_level,
                    data.unit_of_measure,
                    data.hs_code || null,
                  ]
                );
                setShowAddModal(false);
                loadProducts();
              } catch (error) {
                alert("Failed to add product.");
                console.error("Add error:", error);
              }
            }
          }}
          onCancel={() => setShowAddModal(false)}
        />
      )}
      {editingProduct && (
        <ProductForm
          product={editingProduct}
          onSave={async (data) => {
            if (window.electronAPI) {
              try {
                await window.electronAPI.query(
                  `UPDATE products SET barcode = ?, name = ?, description = ?, category_id = ?, supplier_id = ?, buying_price = ?, selling_price = ?, stock_quantity = ?, min_stock_level = ?, unit_of_measure = ?, hs_code = ? WHERE id = ?`,
                  [
                    data.barcode,
                    data.name,
                    data.description,
                    data.category_id,
                    data.supplier_id,
                    data.buying_price,
                    data.selling_price,
                    data.stock_quantity,
                    data.min_stock_level,
                    data.unit_of_measure,
                    data.hs_code || null,
                    editingProduct.id,
                  ]
                );
                setEditingProduct(null);
                loadProducts();
              } catch (error) {
                alert("Failed to update product.");
                console.error("Update error:", error);
              }
            }
          }}
          onCancel={() => setEditingProduct(null)}
        />
      )}
    </div>
  );
};

export default Products;
