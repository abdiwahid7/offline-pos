import React, { useState, useEffect } from 'react';
import { Save, ArrowLeft } from 'lucide-react';
import { Link, useParams, useNavigate } from 'react-router-dom';

const EditSupplier: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    contact_person: '',
    phone: '',
    email: '',
    address: '',
    notes: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [loadingSupplier, setLoadingSupplier] = useState(true);

  useEffect(() => {
    // Handle focus events to prevent input hanging
    const handleFocus = () => {
      // Force reflow to fix input issues
      document.body.style.display = 'none';
      document.body.offsetHeight; // Trigger reflow
      document.body.style.display = '';
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, []);

  useEffect(() => {
    const fetchSupplier = async () => {
      setLoadingSupplier(true);
      try {
        if (window.electronAPI) {
          const result = await window.electronAPI.query(
            'SELECT * FROM suppliers WHERE id = ?',
            [id]
          );
          if (result && result[0]) {
            setFormData({
              name: result[0].name || '',
              contact_person: result[0].contact_person || '',
              phone: result[0].phone || '',
              email: result[0].email || '',
              address: result[0].address || '',
              notes: result[0].notes || ''
            });
          }
        }
      } catch {
        alert('Failed to load supplier');
      } finally {
        setLoadingSupplier(false);
      }
    };
    fetchSupplier();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (window.electronAPI) {
        await window.electronAPI.query(
          `UPDATE suppliers SET name = ?, contact_person = ?, phone = ?, email = ?, address = ?, notes = ? WHERE id = ?`,
          [
            formData.name,
            formData.contact_person,
            formData.phone,
            formData.email,
            formData.address,
            formData.notes,
            id
          ]
        );
        alert('Supplier updated successfully!');
        navigate('/suppliers');
      }
    } catch {
      alert('Failed to update supplier');
    } finally {
      setIsLoading(false);
    }
  };

  if (loadingSupplier) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Loading supplier...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6">
        <div className="flex items-center mb-4">
          <Link to="/suppliers" className="mr-4 p-2 hover:bg-gray-200 rounded-lg transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Edit Supplier</h1>
            <p className="text-gray-600 mt-1">Update supplier details</p>
          </div>
        </div>
      </div>
      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-6 max-w-xl mx-auto">
        <div className="mb-4">
          <label className="block text-gray-700 font-semibold mb-2">Company Name</label>
          <input
            type="text"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
            value={formData.name}
            onChange={e => setFormData({ ...formData, name: e.target.value })}
            required
            autoFocus
          />
        </div>
        <div className="mb-4">
          <label className="block text-gray-700 font-semibold mb-2">Contact Person</label>
          <input
            type="text"
            className="w-full border border-gray-300 rounded-lg px-3 py-2"
            value={formData.contact_person}
            onChange={e => setFormData({ ...formData, contact_person: e.target.value })}
          />
        </div>
        <div className="mb-4">
          <label className="block text-gray-700 font-semibold mb-2">Phone</label>
          <input
            type="text"
            className="w-full border border-gray-300 rounded-lg px-3 py-2"
            value={formData.phone}
            onChange={e => setFormData({ ...formData, phone: e.target.value })}
          />
        </div>
        <div className="mb-4">
          <label className="block text-gray-700 font-semibold mb-2">Email</label>
          <input
            type="email"
            className="w-full border border-gray-300 rounded-lg px-3 py-2"
            value={formData.email}
            onChange={e => setFormData({ ...formData, email: e.target.value })}
          />
        </div>
        <div className="mb-4">
          <label className="block text-gray-700 font-semibold mb-2">Address</label>
          <textarea
            className="w-full border border-gray-300 rounded-lg px-3 py-2"
            value={formData.address}
            onChange={e => setFormData({ ...formData, address: e.target.value })}
          />
        </div>
        <div className="mb-4">
          <label className="block text-gray-700 font-semibold mb-2">Notes</label>
          <textarea
            className="w-full border border-gray-300 rounded-lg px-3 py-2"
            value={formData.notes}
            onChange={e => setFormData({ ...formData, notes: e.target.value })}
            rows={3}
            placeholder="Additional notes about this supplier"
          />
        </div>
        <button
          type="submit"
          className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
          disabled={isLoading}
        >
          <Save className="w-4 h-4" />
          {isLoading ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
};

export default EditSupplier;
