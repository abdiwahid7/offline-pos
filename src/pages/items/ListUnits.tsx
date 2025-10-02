import React, { useState, useEffect } from "react";
import { Scale, Plus, Edit, Trash2, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

interface Unit {
  id: number;
  name: string;
  abbreviation: string;
  type: string;
  product_count?: number;
}

const ListUnits: React.FC = () => {
  const [units, setUnits] = useState<Unit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    abbreviation: "",
    type: "",
    id: undefined as number | undefined,
  });
  const defaultTypes = ["quantity", "weight", "volume", "length"];
  const [typeSuggestions, setTypeSuggestions] =
    useState<string[]>(defaultTypes);
  const [editUnitId, setEditUnitId] = useState<number | null>(null);

  useEffect(() => {
    loadUnits();
  }, []);

  const loadUnits = async () => {
    setIsLoading(true);
    try {
      if (window.electronAPI) {
        const units: Unit[] = await window.electronAPI.query(
          "SELECT * FROM units ORDER BY name"
        );
        // For each unit, count products using it
        const productCounts: { unit_of_measure: string; count: number }[] =
          await window.electronAPI.query(
            "SELECT unit_of_measure, COUNT(*) as count FROM products GROUP BY unit_of_measure"
          );
        const unitCounts: Record<string, number> = {};
        (productCounts || []).forEach((row) => {
          unitCounts[row.unit_of_measure] = row.count;
        });
        const unitsWithCount: Unit[] = (units || []).map((unit) => ({
          ...unit,
          product_count: unitCounts[unit.abbreviation] || 0,
        }));
        setUnits(unitsWithCount);
      }
    } catch (error) {
      setUnits([]);
      console.error("Error loading units:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (window.electronAPI) {
        await window.electronAPI.query(
          "INSERT INTO units (name, abbreviation, type) VALUES (?, ?, ?)",
          [formData.name, formData.abbreviation, formData.type]
        );
        if (formData.type && !typeSuggestions.includes(formData.type)) {
          setTypeSuggestions((prev) => [...prev, formData.type]);
        }
        setShowAddModal(false);
        setFormData({ name: "", abbreviation: "", type: "", id: undefined });
        loadUnits();
      }
    } catch (error) {
      console.error("Error adding unit:", error);
    }
  };

  const handleEditUnit = (unit: Unit) => {
    setFormData({ ...unit });
    setEditUnitId(unit.id);
    setShowEditModal(true);
  };

  const handleUpdateUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (window.electronAPI) {
        await window.electronAPI.query(
          "UPDATE units SET name = ?, abbreviation = ?, type = ? WHERE id = ?",
          [formData.name, formData.abbreviation, formData.type, formData.id]
        );
        if (formData.type && !typeSuggestions.includes(formData.type)) {
          setTypeSuggestions((prev) => [...prev, formData.type]);
        }
        setShowEditModal(false);
        setFormData({ name: "", abbreviation: "", type: "", id: undefined });
        setEditUnitId(null);
        loadUnits();
      }
    } catch (error) {
      console.error("Error updating unit:", error);
    }
  };

  const handleDeleteUnit = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this unit?")) return;
    try {
      if (window.electronAPI) {
        await window.electronAPI.query("DELETE FROM units WHERE id = ?", [id]);
        loadUnits();
      }
    } catch (error) {
      console.error("Error deleting unit:", error);
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "weight":
        return "bg-blue-100 text-blue-800";
      case "volume":
        return "bg-green-100 text-green-800";
      case "length":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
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
              <h1 className="text-3xl font-bold text-gray-900">
                List Units of Measure
              </h1>
              <p className="text-gray-600 mt-1">
                Manage product measurement units
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
          >
            <Plus className="mr-2" size={20} />
            Add Unit
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-600 mt-2">Loading units...</p>
          </div>
        ) : (
          <>
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center">
                <Scale className="text-blue-600 mr-2" size={24} />
                <h2 className="text-xl font-semibold text-gray-900">
                  Units of Measure
                </h2>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Unit Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Abbreviation
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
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
                  {units.map((unit) => (
                    <tr key={unit.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Scale className="text-blue-600 mr-3" size={20} />
                          <div className="text-sm font-medium text-gray-900">
                            {unit.name}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-900 font-mono bg-gray-100 px-2 py-1 rounded">
                          {unit.abbreviation}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getTypeColor(
                            unit.type
                          )}`}
                        >
                          {unit.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-900">
                          {unit.product_count ?? 0} product
                          {unit.product_count === 1 ? "" : "s"}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            className="text-blue-600 hover:text-blue-900"
                            onClick={() => handleEditUnit(unit)}
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            className="text-red-600 hover:text-red-900"
                            onClick={() => handleDeleteUnit(unit.id)}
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

            <div className="p-6 border-t border-gray-200 bg-gray-50">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">
                    {units.filter((u) => u.type === "quantity").length}
                  </div>
                  <div className="text-gray-600">Quantity Units</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {units.filter((u) => u.type === "weight").length}
                  </div>
                  <div className="text-gray-600">Weight Units</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {units.filter((u) => u.type === "volume").length}
                  </div>
                  <div className="text-gray-600">Volume Units</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {units.filter((u) => u.type === "length").length}
                  </div>
                  <div className="text-gray-600">Length Units</div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Add Unit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-semibold mb-4">Add New Unit</h2>
            <form onSubmit={handleAddUnit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Unit Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Gallons"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Abbreviation
                </label>
                <input
                  type="text"
                  value={formData.abbreviation}
                  onChange={(e) =>
                    setFormData({ ...formData, abbreviation: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., gal"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type
                </label>
                <input
                  type="text"
                  list="type-suggestions"
                  value={formData.type}
                  onChange={(e) =>
                    setFormData({ ...formData, type: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., quantity, weight, slice, pack"
                  required
                />
                <datalist id="type-suggestions">
                  {typeSuggestions.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </div>
              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Add Unit
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Unit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-semibold mb-4">Edit Unit</h2>
            <form onSubmit={handleUpdateUnit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Unit Name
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
                  Abbreviation
                </label>
                <input
                  type="text"
                  value={formData.abbreviation}
                  onChange={(e) =>
                    setFormData({ ...formData, abbreviation: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type
                </label>
                <input
                  type="text"
                  list="type-suggestions"
                  value={formData.type}
                  onChange={(e) =>
                    setFormData({ ...formData, type: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
                <datalist id="type-suggestions">
                  {typeSuggestions.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </div>
              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Update Unit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setEditUnitId(null);
                    setFormData({
                      name: "",
                      abbreviation: "",
                      type: "quantity",
                      id: undefined,
                    });
                  }}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ListUnits;
