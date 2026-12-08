import { useEffect, useState } from 'react';
import { Plus, Search, Edit, Eye } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import Toast from '../../components/common/Toast';

export default function StaffManagementPage() {
  const [staff, setStaff] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ full_name: '', username: '', email: '', phone: '', role: 'staff', password: '' });
  const [detail, setDetail] = useState(null);
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const load = async () => {
    const { data } = await api.get('/users', { params: { search, role: roleFilter || undefined } });
    setStaff(data.staff || []);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, roleFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({ full_name: '', username: '', email: '', phone: '', role: 'staff', password: '' });
    setFormOpen(true);
  };

  const openEdit = (u) => {
    setEditing(u);
    setForm({ full_name: u.full_name, username: u.username, email: u.email, phone: u.phone || '', role: u.role, password: '' });
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put('/users', { id: editing.id, ...form });
        notify('Account updated successfully.');
      } else {
        await api.post('/users', form);
        notify('Account created successfully.');
      }
      setFormOpen(false);
      load();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  const handleConfirmToggle = async () => {
    if (!toggleTarget) return;
    const nextActive = Number(toggleTarget.is_active) ? 0 : 1;
    try {
      await api.put('/users', { id: toggleTarget.id, is_active: nextActive });
      notify(`Account ${nextActive ? 'activated' : 'deactivated'} successfully.`);
      setToggleTarget(null);
      load();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-maroon-900">Staff & Account Management</h1>
          <p className="text-xs text-neutral-500">Manage Staff, Manager, and Admin accounts and activation statuses.</p>
        </div>
        <button type="button" onClick={openAdd} className="btn-maroon">
          <Plus className="h-4 w-4" /> Add Staff / Manager
        </button>
      </div>

      <div className="card-se p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search staff name, username, email..." className="input-se pl-9" />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="input-se w-44">
          <option value="">All Roles</option>
          <option value="admin">Admin</option>
          <option value="manager">Manager</option>
          <option value="staff">Staff</option>
        </select>
      </div>

      <div className="card-se overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-100 text-xs font-bold uppercase text-neutral-600">
              <tr>
                <th className="px-4 py-3">Staff ID</th>
                <th className="px-4 py-3">Full Name</th>
                <th className="px-4 py-3">Username / Email</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {staff.map((u) => {
                const isActive = Number(u.is_active) === 1;
                return (
                  <tr key={u.id} className="hover:bg-cream-50">
                    <td className="px-4 py-3 font-bold text-maroon-800">{u.staff_code || `EMP-${u.id}`}</td>
                    <td className="px-4 py-3 font-semibold">{u.full_name}</td>
                    <td className="px-4 py-3 text-xs">{u.email}</td>
                    <td className="px-4 py-3 text-xs">{u.phone || '—'}</td>
                    <td className="px-4 py-3 uppercase text-xs font-bold text-maroon-700">{u.role}</td>
                    <td className="px-4 py-3"><StatusBadge status={isActive ? 'Active' : 'Inactive'} /></td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <button type="button" onClick={() => setDetail(u)} className="text-xs font-bold text-neutral-700 hover:underline inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" /> View
                      </button>
                      <button type="button" onClick={() => openEdit(u)} className="text-xs font-bold text-maroon-700 hover:underline inline-flex items-center gap-1">
                        <Edit className="h-3.5 w-3.5" /> Edit
                      </button>
                      {isActive ? (
                        <button type="button" onClick={() => setToggleTarget(u)} className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-50">
                          Deactivate
                        </button>
                      ) : (
                        <button type="button" onClick={() => setToggleTarget(u)} className="rounded-lg border border-emerald-200 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-50">
                          Activate
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal isOpen={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Account' : 'Add Staff / Manager Account'} maxWidth="max-w-md">
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Full Name *</label>
            <input type="text" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="input-se" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Email *</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value, username: e.target.value })} className="input-se" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Contact Number</label>
            <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-se" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Role</label>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="input-se">
              <option value="staff">Staff</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">
              {editing ? 'New Password (leave blank to keep)' : 'Password *'}
            </label>
            <input type="password" minLength={editing ? 0 : 6} required={!editing} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-se" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-outline">Cancel</button>
            <button type="submit" className="btn-maroon">Save Account</button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal isOpen={Boolean(detail)} onClose={() => setDetail(null)} title="Account Details" maxWidth="max-w-md">
        {detail && (
          <div className="space-y-2 text-sm">
            <p><strong>Staff ID:</strong> {detail.staff_code}</p>
            <p><strong>Name:</strong> {detail.full_name}</p>
            <p><strong>Email / Username:</strong> {detail.email}</p>
            <p><strong>Contact:</strong> {detail.phone || '—'}</p>
            <p><strong>Role:</strong> <span className="uppercase font-bold">{detail.role}</span></p>
            <p><strong>Status:</strong> <StatusBadge status={Number(detail.is_active) ? 'Active' : 'Inactive'} /></p>
          </div>
        )}
      </Modal>

      {/* Activate / Deactivate Confirmation Modal */}
      <Modal isOpen={Boolean(toggleTarget)} onClose={() => setToggleTarget(null)} title={Number(toggleTarget?.is_active) ? 'Confirm Deactivate' : 'Confirm Activate'} maxWidth="max-w-md">
        <div className="space-y-4">
          <p className="text-sm text-neutral-700">
            Are you sure you want to {Number(toggleTarget?.is_active) ? 'deactivate' : 'activate'}{' '}
            <strong>{toggleTarget?.full_name}</strong> ({toggleTarget?.email})?
          </p>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setToggleTarget(null)} className="btn-outline">Cancel</button>
            <button type="button" onClick={handleConfirmToggle} className="btn-maroon">
              {Number(toggleTarget?.is_active) ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        </div>
      </Modal>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
