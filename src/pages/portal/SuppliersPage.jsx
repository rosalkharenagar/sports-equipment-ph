import { useEffect, useState } from 'react';
import { Plus, Search, Edit, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import Toast from '../../components/common/Toast';

const EMPTY = {
  company_name: '',
  contact_person: '',
  contact_number: '',
  email: '',
  address: '',
  supplied_category: '',
  status: 'Active',
};

export default function SuppliersPage() {
  const { user } = useAuth();
  const canDelete = ['admin', 'manager'].includes(user?.role);

  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [toast, setToast] = useState(null);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const load = async () => {
    const { data } = await api.get('/suppliers', { params: { search, status: status || undefined } });
    setSuppliers(data.suppliers || []);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY);
    setFormOpen(true);
  };

  const openEdit = (s) => {
    setEditing(s);
    setForm({
      company_name: s.company_name,
      contact_person: s.contact_person,
      contact_number: s.contact_number,
      email: s.email || '',
      address: s.address || '',
      supplied_category: s.supplied_category || '',
      status: s.status,
    });
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put('/suppliers', { id: editing.id, ...form });
        notify('Supplier updated.');
      } else {
        await api.post('/suppliers', form);
        notify('Supplier added.');
      }
      setFormOpen(false);
      load();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/suppliers?id=${id}`);
      notify('Supplier removed.');
      load();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-maroon-700">Supplier Management</h1>
          <p className="text-xs text-neutral-500">Manage Philippine sports equipment distributors and vendor contacts.</p>
        </div>
        <button type="button" onClick={openAdd} className="btn-maroon">
          <Plus className="h-4 w-4" /> Add Supplier
        </button>
      </div>

      <div className="card-se p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search company, contact person, category..." className="input-se pl-9" />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-se w-44">
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      <div className="card-se overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-maroon-700 text-xs font-bold uppercase text-white">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Company Name</th>
                <th className="px-4 py-3">Contact Person</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Supplied Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {suppliers.map((s) => (
                <tr key={s.id} className="hover:bg-cream-50">
                  <td className="px-4 py-3 font-bold text-maroon-700">{s.supplier_code}</td>
                  <td className="px-4 py-3">
                    <p className="font-bold">{s.company_name}</p>
                    <p className="text-xs text-neutral-500">{s.address}</p>
                  </td>
                  <td className="px-4 py-3">{s.contact_person}</td>
                  <td className="px-4 py-3 text-xs">
                    <p>{s.contact_number}</p>
                    <p className="text-neutral-500">{s.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">{s.supplied_category}</td>
                  <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button type="button" onClick={() => openEdit(s)} className="text-xs font-bold text-maroon-700 hover:underline inline-flex items-center gap-1">
                      <Edit className="h-3.5 w-3.5" /> Edit
                    </button>
                    {canDelete && (
                      <button type="button" onClick={() => handleDelete(s.id)} className="text-xs font-bold text-rose-600 hover:underline inline-flex items-center gap-1">
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Supplier' : 'Add Supplier'} maxWidth="max-w-lg">
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Company Name *</label>
              <input type="text" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} className="input-se" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Contact Person *</label>
              <input type="text" value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className="input-se" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Contact Number *</label>
              <input type="text" value={form.contact_number} onChange={(e) => setForm({ ...form, contact_number: e.target.value })} className="input-se" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-se" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Supplied Category</label>
            <input type="text" value={form.supplied_category} onChange={(e) => setForm({ ...form, supplied_category: e.target.value })} placeholder="Pickleball & Racket Sports" className="input-se" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Address</label>
            <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-se" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-outline">Cancel</button>
            <button type="submit" className="btn-maroon">Save Supplier</button>
          </div>
        </form>
      </Modal>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
