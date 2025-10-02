import { useState, useEffect } from "react";
import { Search, Edit, Trash2, Plus, Phone, Mail, MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { DatabaseService } from "../../services/DatabaseService";

interface Supplier {
  id: number;
  company_name: string;
  contact_person: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  created_at: string;
}

export default function SuppliersList() {
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [filteredSuppliers, setFilteredSuppliers] = useState<Supplier[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSuppliers();
  }, []);

  useEffect(() => {
    const filtered = suppliers.filter((supplier) => {
      const search = searchTerm.toLowerCase();
      return (
        (supplier.company_name &&
          supplier.company_name.toLowerCase().includes(search)) ||
        (supplier.contact_person &&
          supplier.contact_person.toLowerCase().includes(search)) ||
        (supplier.phone && supplier.phone.includes(searchTerm)) ||
        (supplier.email && supplier.email.toLowerCase().includes(search)) ||
        (supplier.notes && supplier.notes.toLowerCase().includes(search))
      );
    });
    setFilteredSuppliers(filtered);
  }, [suppliers, searchTerm]);

  const loadSuppliers = async () => {
    try {
      setLoading(true);
      const db = DatabaseService.getInstance();
      // Use direct query since getSuppliers() does not exist
      const suppliersData = await db.query(
        "SELECT id, name as company_name, contact_person, phone, email, address, notes, created_at FROM suppliers ORDER BY name"
      );
      setSuppliers(suppliersData);
    } catch (error) {
      console.error("Error loading suppliers:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSupplier = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this supplier?")) {
      try {
        const db = DatabaseService.getInstance();
        // Check for references in products, purchases, goods_receipts, supplier_payments
        const [productCount, purchaseCount, receiptCount, paymentCount] =
          await Promise.all([
            db.query(
              "SELECT COUNT(*) as count FROM products WHERE supplier_id = ?",
              [id]
            ),
            db.query(
              "SELECT COUNT(*) as count FROM purchases WHERE supplier_id = ?",
              [id]
            ),
            db.query(
              "SELECT COUNT(*) as count FROM goods_receipts WHERE supplier_id = ?",
              [id]
            ),
            db.query(
              "SELECT COUNT(*) as count FROM supplier_payments WHERE supplier_id = ?",
              [id]
            ),
          ]);
        if (
          productCount[0].count > 0 ||
          purchaseCount[0].count > 0 ||
          receiptCount[0].count > 0 ||
          paymentCount[0].count > 0
        ) {
          alert(
            "Cannot delete supplier: This supplier is still referenced by products, purchases, receipts, or payments. Please reassign or remove those records first."
          );
          return;
        }
        await db.deleteSupplier(id);
        await loadSuppliers();
      } catch (error) {
        console.error("Error deleting supplier:", error);
        alert("Error deleting supplier");
      }
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Loading suppliers...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Suppliers List</h1>
        <button
          onClick={() => (window.location.href = "/suppliers/new")}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add New Supplier
        </button>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search suppliers by name, contact, phone, or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Suppliers Grid */}
      {filteredSuppliers.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-500 mb-4">
            {searchTerm
              ? "No suppliers found matching your search."
              : "No suppliers found."}
          </div>
          {!searchTerm && (
            <button
              onClick={() => (window.location.href = "/suppliers/new")}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
            >
              Add Your First Supplier
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 overflow-y-auto max-h-[400px]">
          {filteredSuppliers.map((supplier) => (
            <div
              key={supplier.id}
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-semibold text-gray-800 truncate">
                  {supplier.company_name}
                </h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => navigate(`/suppliers/edit/${supplier.id}`)}
                    className="text-blue-600 hover:text-blue-800 p-1"
                    title="Edit Supplier"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteSupplier(supplier.id)}
                    className="text-red-600 hover:text-red-800 p-1"
                    title="Delete Supplier"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {supplier.contact_person && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <div className="w-4 h-4 bg-gray-200 rounded-full flex items-center justify-center">
                      <span className="text-xs">👤</span>
                    </div>
                    <span>{supplier.contact_person}</span>
                  </div>
                )}

                {supplier.phone && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <span>{supplier.phone}</span>
                  </div>
                )}

                {supplier.email && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Mail className="w-4 h-4 text-gray-400" />
                    <span className="truncate">{supplier.email}</span>
                  </div>
                )}

                {supplier.address && (
                  <div className="flex items-start gap-2 text-sm text-gray-600">
                    <MapPin className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <span className="line-clamp-2">{supplier.address}</span>
                  </div>
                )}

                {supplier.notes && (
                  <div className="flex items-start gap-2 text-sm text-gray-600">
                    <div className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0">
                      📝
                    </div>
                    <span className="line-clamp-2">{supplier.notes}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="text-xs text-gray-500">
                  Added: {new Date(supplier.created_at).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary */}
      <div className="mt-8 bg-gray-50 rounded-lg p-4">
        <div className="text-sm text-gray-600">
          Showing {filteredSuppliers.length} of {suppliers.length} suppliers
          {searchTerm && ` matching "${searchTerm}"`}
        </div>
      </div>
    </div>
  );
}
