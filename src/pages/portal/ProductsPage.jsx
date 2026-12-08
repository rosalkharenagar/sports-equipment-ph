import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, LayoutGrid, List, Eye, Edit, Trash2, Upload } from 'lucide-react';
import { api, formatPeso, getErrorMessage, resolveImage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import Toast from '../../components/common/Toast';

const EMPTY_FORM = {
  product_code: '',
  name: '',
  category_id: '',
  image_url: 'images/products/basketball.jpg',
  description: '',
  unit: 'piece',
  price: '',
  quantity_on_hand: '',
  reorder_level: '5',
  batch_number: '',
  expiration_date: '',
  status: 'Active',
};

export default function ProductsPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const canDelete = ['admin', 'manager'].includes(user?.role);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [viewMode, setViewMode] = useState('grid');
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState(searchParams.get('categoryId') || '');
  const [stockStatus, setStockStatus] = useState('');
  const [sort, setSort] = useState('id_asc');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [viewProduct, setViewProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState(null);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const load = async () => {
    const [pRes, cRes] = await Promise.all([
      api.get('/products', { params: { search, categoryId: categoryId || undefined, stockStatus: stockStatus || undefined, sort } }),
      api.get('/categories'),
    ]);
    setProducts(pRes.data.products || []);
    setCategories(cRes.data.categories || []);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, categoryId, stockStatus, sort]);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, category_id: categories[0]?.id ? String(categories[0].id) : '1' });
    setFormOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p.id);
    setForm({
      product_code: p.product_code,
      name: p.name,
      category_id: String(p.category_id),
      image_url: p.image_url,
      description: p.description,
      unit: p.unit,
      price: String(p.price),
      quantity_on_hand: String(p.quantity_on_hand),
      reorder_level: String(p.reorder_level),
      batch_number: p.batch_number || '',
      expiration_date: p.expiration_date || '',
      status: p.status,
    });
    setFormOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      notify('Please pick an image smaller than 2MB.', 'error');
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const { data } = await api.post('/upload', { dataUrl });
      setForm((prev) => ({ ...prev, image_url: data.imageUrl }));
      notify('Product image ready to save.');
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, category_id: Number(form.category_id), price: Number(form.price), quantity_on_hand: Number(form.quantity_on_hand), reorder_level: Number(form.reorder_level) };
      if (editingId) {
        await api.put('/products', { id: editingId, ...payload });
        notify('Product updated successfully.');
      } else {
        await api.post('/products', payload);
        notify('Product added successfully.');
      }
      setFormOpen(false);
      load();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const { data } = await api.delete(`/products?id=${deleteTarget.id}`);
      notify(data.message);
      setDeleteTarget(null);
      load();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-maroon-900">Product Management</h1>
          <p className="text-xs text-neutral-500">Manage Philippine Sports Equipment items, prices, stock, and product images.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setViewMode(viewMode === 'grid' ? 'table' : 'grid')} className="btn-outline">
            {viewMode === 'grid' ? <List className="h-4 w-4" /> : <LayoutGrid className="h-4 w-4" />}
            {viewMode === 'grid' ? 'Table View' : 'Grid View'}
          </button>
          <button type="button" onClick={openAdd} className="btn-maroon">
            <Plus className="h-4 w-4" /> Add Product
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card-se p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by product name or ID..." className="input-se pl-9" />
        </div>
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="input-se w-48">
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={stockStatus} onChange={(e) => setStockStatus(e.target.value)} className="input-se w-40">
          <option value="">All Stock</option>
          <option value="In Stock">In Stock</option>
          <option value="Low Stock">Low Stock</option>
          <option value="Out of Stock">Out of Stock</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-se w-44">
          <option value="id_asc">Default Order</option>
          <option value="name_asc">Name (A-Z)</option>
          <option value="price_asc">Price (Low-High)</option>
          <option value="price_desc">Price (High-Low)</option>
          <option value="stock_asc">Stock (Low-High)</option>
        </select>
      </div>

      {/* Grid or Table */}
      {viewMode === 'grid' ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <div key={p.id} className="card-se overflow-hidden flex flex-col">
              <div className="relative h-48 bg-cream-50 p-3 flex items-center justify-center border-b border-cream-200">
                <img src={resolveImage(p.image_url)} alt={p.name} className="h-full object-contain" />
                <span className="absolute left-3 top-3 rounded-lg bg-white px-2 py-0.5 text-[11px] font-bold text-maroon-800 border border-cream-200">
                  {p.product_code}
                </span>
                <div className="absolute right-3 top-3">
                  <StatusBadge status={p.stock_status} />
                </div>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <p className="text-[11px] font-bold uppercase text-maroon-700">{p.category_name}</p>
                  <h3 className="font-bold text-neutral-900">{p.name}</h3>
                  <p className="text-sm font-extrabold text-maroon-800 mt-1">
                    {formatPeso(p.price)} <span className="text-xs font-normal text-neutral-500">/ {p.unit}</span>
                  </p>
                  <p className="text-xs text-neutral-600 mt-0.5">Available Stock: <strong>{p.quantity_on_hand}</strong> {p.unit}(s)</p>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-cream-200">
                  <button type="button" onClick={() => setViewProduct(p)} className="btn-outline flex-1 py-1.5 text-xs">
                    <Eye className="h-3.5 w-3.5" /> View Details
                  </button>
                  <button type="button" onClick={() => openEdit(p)} className="btn-maroon flex-1 py-1.5 text-xs">
                    <Edit className="h-3.5 w-3.5" /> Edit
                  </button>
                  {canDelete && (
                    <button type="button" onClick={() => setDeleteTarget(p)} className="rounded-xl border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card-se overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-cream-100 text-xs font-bold uppercase text-neutral-600">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-cream-50">
                    <td className="px-4 py-3 flex items-center gap-3">
                      <img src={resolveImage(p.image_url)} alt={p.name} className="h-10 w-10 rounded-lg bg-cream-50 object-contain p-1 border border-cream-200" />
                      <span className="font-bold">{p.name}</span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-maroon-800">{p.product_code}</td>
                    <td className="px-4 py-3">{p.category_name}</td>
                    <td className="px-4 py-3 font-bold">{formatPeso(p.price)} / {p.unit}</td>
                    <td className="px-4 py-3">{p.quantity_on_hand}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.stock_status} /></td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button type="button" onClick={() => setViewProduct(p)} className="text-xs font-bold text-neutral-700 hover:underline">View</button>
                      <button type="button" onClick={() => openEdit(p)} className="text-xs font-bold text-maroon-700 hover:underline">Edit</button>
                      {canDelete && (
                        <button type="button" onClick={() => setDeleteTarget(p)} className="text-xs font-bold text-rose-600 hover:underline">Delete</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal isOpen={formOpen} onClose={() => setFormOpen(false)} title={editingId ? 'Edit Product' : 'Add New Product'} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Product Name *</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-se" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Product ID *</label>
              <input type="text" value={form.product_code} onChange={(e) => setForm({ ...form, product_code: e.target.value })} placeholder="PH-010" className="input-se" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Category *</label>
              <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="input-se" required>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Unit of Measurement *</label>
              <input type="text" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="piece / pair / set" className="input-se" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Unit Price (₱) *</label>
              <input type="number" step="0.01" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="input-se" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Quantity on Hand *</label>
              <input type="number" min="0" value={form.quantity_on_hand} onChange={(e) => setForm({ ...form, quantity_on_hand: e.target.value })} className="input-se" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Reorder Level</label>
              <input type="number" min="0" value={form.reorder_level} onChange={(e) => setForm({ ...form, reorder_level: e.target.value })} className="input-se" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Batch Number</label>
              <input type="text" value={form.batch_number} onChange={(e) => setForm({ ...form, batch_number: e.target.value })} className="input-se" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Expiration / Warranty Date</label>
              <input type="date" value={form.expiration_date} onChange={(e) => setForm({ ...form, expiration_date: e.target.value })} className="input-se" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Product Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input-se">
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Product Image URL or Upload</label>
            <div className="flex flex-wrap gap-2">
              <input type="text" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="input-se flex-1" />
              <label className="btn-outline cursor-pointer">
                <Upload className="h-4 w-4" /> {uploading ? 'Uploading...' : 'Upload'}
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Description</label>
            <textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-se" required />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-outline">Cancel</button>
            <button type="submit" className="btn-maroon">Save Product</button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal isOpen={Boolean(viewProduct)} onClose={() => setViewProduct(null)} title={viewProduct?.name || 'Product Details'}>
        {viewProduct && (
          <div className="space-y-4 text-sm">
            <img src={resolveImage(viewProduct.image_url)} alt={viewProduct.name} className="mx-auto h-52 object-contain rounded-xl bg-cream-50 p-3 border border-cream-200" />
            <div className="flex justify-between items-center">
              <span className="font-bold text-maroon-800">{viewProduct.product_code} · {viewProduct.category_name}</span>
              <StatusBadge status={viewProduct.stock_status} />
            </div>
            <p className="text-neutral-700">{viewProduct.description}</p>
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-cream-50 p-3 border border-cream-200">
              <div><span className="text-neutral-500">Price:</span> <strong>{formatPeso(viewProduct.price)} / {viewProduct.unit}</strong></div>
              <div><span className="text-neutral-500">Stock:</span> <strong>{viewProduct.quantity_on_hand}</strong></div>
              <div><span className="text-neutral-500">Reorder Level:</span> <strong>{viewProduct.reorder_level}</strong></div>
              <div><span className="text-neutral-500">Batch:</span> <strong>{viewProduct.batch_number || '—'}</strong></div>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <Modal isOpen={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Delete Product" maxWidth="max-w-md">
        <div className="space-y-4">
          <p className="text-sm text-neutral-700">
            Are you sure you want to delete <strong>{deleteTarget?.name}</strong> ({deleteTarget?.product_code})?
          </p>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setDeleteTarget(null)} className="btn-outline">Cancel</button>
            <button type="button" onClick={handleDelete} className="btn-maroon">Confirm Delete</button>
          </div>
        </div>
      </Modal>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
