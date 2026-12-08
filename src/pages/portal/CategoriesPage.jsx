import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Edit, Trash2, ArrowRight } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import Toast from '../../components/common/Toast';

export default function CategoriesPage({ base = '/admin' }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canEdit = ['admin', 'manager'].includes(user?.role);

  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('Active');
  const [toast, setToast] = useState(null);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const load = async () => {
    const { data } = await api.get('/categories', { params: { search } });
    setCategories(data.categories || []);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setStatus('Active');
    setFormOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setStatus(cat.status);
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put('/categories', { id: editing.id, name, description, status });
        notify('Category updated.');
      } else {
        await api.post('/categories', { name, description, status });
        notify('Category added.');
      }
      setFormOpen(false);
      load();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  const handleDelete = async (cat) => {
    try {
      const { data } = await api.delete(`/categories?id=${cat.id}`);
      notify(data.message);
      load();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-maroon-900">Category Management</h1>
          <p className="text-xs text-neutral-500">Organize Philippine sports equipment into clean product categories.</p>
        </div>
        {canEdit && (
          <button type="button" onClick={openAdd} className="btn-maroon">
            <Plus className="h-4 w-4" /> Add Category
          </button>
        )}
      </div>

      <div className="card-se p-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search categories..." className="input-se pl-9" />
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {categories.map((cat) => (
          <div key={cat.id} className="card-se p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <StatusBadge status={cat.status} />
                <span className="text-xs font-bold text-maroon-700">{cat.product_count} Products</span>
              </div>
              <h3 className="text-lg font-extrabold text-neutral-900">{cat.name}</h3>
              <p className="text-xs text-neutral-600">{cat.description}</p>
            </div>
            <div className="flex items-center justify-between gap-2 pt-3 border-t border-cream-200">
              <button
                type="button"
                onClick={() => navigate(`${base}/products?categoryId=${cat.id}`)}
                className="btn-outline py-1.5 px-3 text-xs"
              >
                View Products <ArrowRight className="h-3.5 w-3.5" />
              </button>
              {canEdit && (
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => openEdit(cat)} className="rounded-lg p-1.5 text-maroon-700 hover:bg-maroon-50">
                    <Edit className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => handleDelete(cat)} className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal isOpen={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Category' : 'Add Category'} maxWidth="max-w-md">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Category Name *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-se" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Description</label>
            <textarea rows="3" value={description} onChange={(e) => setDescription(e.target.value)} className="input-se" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-se">
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-outline">Cancel</button>
            <button type="submit" className="btn-maroon">Save Category</button>
          </div>
        </form>
      </Modal>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
