import React, { useState, useEffect } from 'react';
import { Plus, Save, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

interface ProductGroup {
  id: number;
  name: string;
}

const NewProductSubGroup: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    code: '',
    parent_group_id: ''
  });
  const [productGroups, setProductGroups] = useState<ProductGroup[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadProductGroups();
  }, []);

  const loadProductGroups = async () => {
    try {
      if (window.electronAPI) {
        const groups = await window.electronAPI.query('SELECT * FROM categories ORDER BY name');
        setProductGroups(groups);
      }
    } catch (error) {
      console.error('Error loading product groups:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      if (window.electronAPI) {
        await window.electronAPI.query(
          'INSERT INTO categories (name, description, parent_id) VALUES (?, ?, ?)',
          [formData.name, formData.description, formData.parent_group_id || null]
        );
        setFormData({ name: '', description: '', code: '', parent_group_id: '' });
        alert('Product sub group created successfully!');
      }
    } catch (error) {
      console.error('Error creating product sub group:', error);
      alert('Failed to create product sub group');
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
            <h1 className="text-3xl font-bold text-gray-900">New Product Sub Group</h1>
            <p className="text-gray-600 mt-1">Create a new product subcategory (Ctrl+S)</p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Parent Group *
              </label>
              <select
                value={formData.parent_group_id}
                onChange={(e) => setFormData({...formData, parent_group_id: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select Parent Group</option>
                {productGroups.map(group => (
                  <option key={group.id} value={group.id}>{group.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Sub Group Code
                </label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({...formData, code: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., ELEC-MOB, FOOD-BEV"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Sub Group Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter sub group name"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter sub group description"
              />
            </div>

            <div className="flex space-x-4 pt-6">
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center justify-center"
              >
                {isLoading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                ) : (
                  <>
                    <Save size={20} className="mr-2" />
                    Create Sub Group
                  </>
                )}
              </button>
              <Link
                to="/"
                className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 transition-colors text-center"
              >
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default NewProductSubGroup;