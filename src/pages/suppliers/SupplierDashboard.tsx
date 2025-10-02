import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Truck,
  Phone,
  Mail,
  MapPin,
  Package,
} from "lucide-react";

interface Supplier {
  id: number;
  name: string;
  contact_person: string;
  phone: string;
  email: string;
  address: string;
  balance: number;
  created_at: string;
}

const Suppliers: React.FC = () => {
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  // Always use KES for Kenya localization

  useEffect(() => {
    loadSuppliers();
  }, []);

  const loadSuppliers = async () => {
    try {
      if (window.electronAPI) {
        const supplierList = await window.electronAPI.query(
          "SELECT * FROM suppliers ORDER BY name"
        );

        if (!supplierList || supplierList.length === 0) {
          setSuppliers([]);
          return;
        }

        const supplierIds = supplierList
          .map((supplier: Supplier) => supplier.id)
          .join(",");

        // Batch queries for all suppliers
        const [grs, payments, receipts, returns] = await Promise.all([
          window.electronAPI.query(
            `SELECT supplier_id, COALESCE(SUM(total), 0) as purchases FROM goods_receipts WHERE supplier_id IN (${supplierIds}) GROUP BY supplier_id`
          ),
          window.electronAPI.query(
            `SELECT supplier_id, COALESCE(SUM(amount), 0) as payments FROM supplier_payments WHERE supplier_id IN (${supplierIds}) GROUP BY supplier_id`
          ),
          window.electronAPI.query(
            `SELECT supplier_id, COALESCE(SUM(amount), 0) as receipts FROM supplier_receipts WHERE supplier_id IN (${supplierIds}) GROUP BY supplier_id`
          ),
          window.electronAPI.query(
            `SELECT supplier_id, COALESCE(SUM(total_amount), 0) as returns FROM goods_returns WHERE supplier_id IN (${supplierIds}) GROUP BY supplier_id`
          ),
        ]);

        const purchasesMap: Record<number, number> = {};
        (grs || []).forEach(
          (row: { supplier_id: number; purchases: number }) => {
            purchasesMap[row.supplier_id] = row.purchases;
          }
        );

        const paymentsMap: Record<number, number> = {};
        (payments || []).forEach(
          (row: { supplier_id: number; payments: number }) => {
            paymentsMap[row.supplier_id] = row.payments;
          }
        );

        const receiptsMap: Record<number, number> = {};
        (receipts || []).forEach(
          (row: { supplier_id: number; receipts: number }) => {
            receiptsMap[row.supplier_id] = row.receipts;
          }
        );

        const returnsMap: Record<number, number> = {};
        (returns || []).forEach(
          (row: { supplier_id: number; returns: number }) => {
            returnsMap[row.supplier_id] = row.returns;
          }
        );

        const suppliersWithBalance = supplierList.map((supplier: Supplier) => {
          const purchases = purchasesMap[supplier.id] || 0;
          const paymentsTotal = paymentsMap[supplier.id] || 0;
          const receiptsTotal = receiptsMap[supplier.id] || 0;
          const returnsTotal = returnsMap[supplier.id] || 0;
          const balance =
            purchases - (paymentsTotal + receiptsTotal + returnsTotal);
          return { ...supplier, balance };
        });

        setSuppliers(suppliersWithBalance);
      }
    } catch (error) {
      console.error("Error loading suppliers:", error);
    }
  };

  const filteredSuppliers = suppliers.filter(
    (supplier) =>
      supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      supplier.contact_person
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      supplier.phone.includes(searchTerm) ||
      supplier.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const SupplierForm = ({
    supplier,
    onSave,
    onCancel,
  }: {
    supplier?: Supplier;
    onSave: (data: Record<string, unknown>) => void;
    onCancel: () => void;
  }) => {
    const [formData, setFormData] = useState({
      name: supplier?.name || "",
      contact_person: supplier?.contact_person || "",
      phone: supplier?.phone || "",
      email: supplier?.email || "",
      address: supplier?.address || "",
    });

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      onSave(formData);
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md">
          <h2 className="text-xl font-semibold mb-4">
            {supplier ? "Edit Supplier" : "Add New Supplier"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Company Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Contact Person
              </label>
              <input
                type="text"
                value={formData.contact_person}
                onChange={(e) =>
                  setFormData({ ...formData, contact_person: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Address
              </label>
              <textarea
                value={formData.address}
                onChange={(e) =>
                  setFormData({ ...formData, address: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={3}
              />
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="submit"
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
              >
                {supplier ? "Update" : "Add"} Supplier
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

  const handleAddSupplier = async (data: Record<string, unknown>) => {
    try {
      if (window.electronAPI) {
        await window.electronAPI.query(
          `INSERT INTO suppliers (name, contact_person, phone, email, address, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
          [
            data.name,
            data.contact_person,
            data.phone,
            data.email,
            data.address,
            new Date().toISOString(),
          ]
        );
        setShowAddModal(false);
        loadSuppliers();
      }
    } catch (error) {
      console.error("Error adding supplier:", error);
      alert("Failed to add supplier");
    }
  };

  const handleUpdateSupplier = async (data: Record<string, unknown>) => {
    if (!editingSupplier) return;
    try {
      if (window.electronAPI) {
        await window.electronAPI.query(
          `UPDATE suppliers SET name = ?, contact_person = ?, phone = ?, email = ?, address = ? WHERE id = ?`,
          [
            data.name,
            data.contact_person,
            data.phone,
            data.email,
            data.address,
            editingSupplier.id,
          ]
        );
        setEditingSupplier(null);
        loadSuppliers();
      }
    } catch (error) {
      console.error("Error updating supplier:", error);
      alert("Failed to update supplier");
    }
  };

  const handleDeleteSupplier = async (supplier: Supplier) => {
    if (
      !window.confirm(
        `Are you sure you want to delete supplier "${supplier.name}"?`
      )
    )
      return;
    try {
      if (window.electronAPI) {
        // Check for references in products, purchases, goods_receipts, supplier_payments
        const [productCount, purchaseCount, receiptCount, paymentCount] =
          await Promise.all([
            window.electronAPI.query(
              "SELECT COUNT(*) as count FROM products WHERE supplier_id = ?",
              [supplier.id]
            ),
            window.electronAPI.query(
              "SELECT COUNT(*) as count FROM purchases WHERE supplier_id = ?",
              [supplier.id]
            ),
            window.electronAPI.query(
              "SELECT COUNT(*) as count FROM goods_receipts WHERE supplier_id = ?",
              [supplier.id]
            ),
            window.electronAPI.query(
              "SELECT COUNT(*) as count FROM supplier_payments WHERE supplier_id = ?",
              [supplier.id]
            ),
          ]);
        if (
          productCount[0].count > 0 ||
          purchaseCount[0].count > 0 ||
          receiptCount[0].count > 0 ||
          paymentCount[0].count > 0
        ) {
          alert(
            `Cannot delete supplier: This supplier is still referenced by products, purchases, receipts, or payments. Please reassign or remove those records first.`
          );
          return;
        }
        await window.electronAPI.query(`DELETE FROM suppliers WHERE id = ?`, [
          supplier.id,
        ]);
        loadSuppliers();
      }
    } catch (error) {
      console.error("Error deleting supplier:", error);
      alert("Failed to delete supplier");
    }
  };

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-3xl font-bold text-gray-900">Suppliers</h1>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
          >
            <Plus className="mr-2" size={20} />
            Add Supplier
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
            placeholder="Search suppliers..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Supplier Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-blue-100 p-3 rounded-full">
              <Truck className="text-blue-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Total Suppliers
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {suppliers.length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-green-100 p-3 rounded-full">
              <Package className="text-green-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Payable</p>
              <p className="text-2xl font-bold text-gray-900">
                Ksh{" "}
                {suppliers
                  .reduce((sum, s) => sum + Math.max(0, -s.balance), 0)
                  .toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-purple-100 p-3 rounded-full">
              <Package className="text-purple-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Active Suppliers
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {suppliers.filter((s) => s.balance !== 0).length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Suppliers Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Supplier
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contact Information
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Balance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Since
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredSuppliers.map((supplier) => (
                <tr key={supplier.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <Truck className="text-blue-600" size={20} />
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">
                          {supplier.name}
                        </div>
                        <div className="text-sm text-gray-500">
                          Contact: {supplier.contact_person || "Not specified"}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="space-y-1">
                      <div className="text-sm text-gray-900 flex items-center">
                        <Phone size={12} className="mr-2" />
                        {supplier.phone || "No phone"}
                      </div>
                      <div className="text-sm text-gray-500 flex items-center">
                        <Mail size={12} className="mr-2" />
                        {supplier.email || "No email"}
                      </div>
                      <div className="text-sm text-gray-500 flex items-center">
                        <MapPin size={12} className="mr-2" />
                        {supplier.address
                          ? supplier.address.substring(0, 30) + "..."
                          : "No address"}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {supplier.balance === 0 ? (
                      <span className="text-sm font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        Settled
                      </span>
                    ) : supplier.balance > 0 ? (
                      <span className="text-sm font-medium text-red-700 bg-red-100 px-2 py-1 rounded">
                        You Owe{" "}
                        <b className="ml-1">
                          Ksh{" "}
                          {supplier.balance.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </b>
                      </span>
                    ) : (
                      <span className="text-sm font-medium text-green-700 bg-green-100 px-2 py-1 rounded">
                        They Owe You{" "}
                        <b className="ml-1">
                          Ksh{" "}
                          {Math.abs(supplier.balance).toLocaleString(
                            undefined,
                            {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            }
                          )}
                        </b>
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(supplier.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => setEditingSupplier(supplier)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Edit Supplier"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteSupplier(supplier)}
                        className="text-red-600 hover:text-red-900"
                        title="Delete Supplier"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredSuppliers.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-6 text-gray-500">
                    No suppliers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left"
              onClick={() => navigate("/suppliers/receive-goods")}
            >
              <Package className="text-blue-500 mb-2" size={24} />
              <h3 className="font-medium text-gray-900">
                Create Purchase Order
              </h3>
              <p className="text-sm text-gray-500">
                Order products from suppliers
              </p>
            </button>
            <button
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left"
              onClick={() => navigate("/suppliers/make-payment")}
            >
              <Package className="text-green-500 mb-2" size={24} />
              <h3 className="font-medium text-gray-900">Record Payment</h3>
              <p className="text-sm text-gray-500">Pay supplier invoices</p>
            </button>
            <button
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left"
              onClick={() => navigate("/suppliers/receive-goods")}
            >
              <Truck className="text-purple-500 mb-2" size={24} />
              <h3 className="font-medium text-gray-900">Receive Goods</h3>
              <p className="text-sm text-gray-500">
                Process incoming deliveries
              </p>
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showAddModal && (
        <SupplierForm
          onSave={handleAddSupplier}
          onCancel={() => setShowAddModal(false)}
        />
      )}

      {editingSupplier && (
        <SupplierForm
          supplier={editingSupplier}
          onSave={handleUpdateSupplier}
          onCancel={() => setEditingSupplier(null)}
        />
      )}
    </div>
  );
};

export default Suppliers;
