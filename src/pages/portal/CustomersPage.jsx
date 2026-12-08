import { useEffect, useState } from 'react';
import { Search, Eye, Edit } from 'lucide-react';
import { api, formatPeso, getErrorMessage } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import Toast from '../../components/common/Toast';

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [detail, setDetail] = useState(null);
  const [editCust, setEditCust] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const load = async () => {
    const { data } = await api.get('/customers', { params: { search, status: status || undefined } });
    setCustomers(data.customers || []);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status]);

  const openDetails = async (id) => {
    const { data } = await api.get(`/customers?id=${id}`);
    setDetail(data);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      await api.put('/customers', editCust);
      notify('Customer updated.');
      setEditCust(null);
      load();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  const toggleActive = async (c) => {
    try {
      await api.put('/customers', { id: c.id, is_active: c.is_active ? 0 : 1 });
      notify(`Customer ${c.is_active ? 'deactivated' : 'activated'}.`);
      load();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-maroon-900">Customer Management</h1>
        <p className="text-xs text-neutral-500">View customer profiles, delivery addresses, order history, and account status.</p>
      </div>

      <div className="card-se p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search customer name, ID, email..." className="input-se pl-9" />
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
            <thead className="bg-cream-100 text-xs font-bold uppercase text-neutral-600">
              <tr>
                <th className="px-4 py-3">Customer ID</th>
                <th className="px-4 py-3">Full Name</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Delivery Address</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Total Purchases</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-cream-50">
                  <td className="px-4 py-3 font-bold text-maroon-800">{c.customer_code}</td>
                  <td className="px-4 py-3">
                    <p className="font-bold">{c.full_name}</p>
                    <p className="text-xs text-neutral-500">{c.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">{c.contact_number}</td>
                  <td className="px-4 py-3 text-xs max-w-[220px] truncate">{c.delivery_address || '—'}</td>
                  <td className="px-4 py-3 font-semibold">{c.total_orders}</td>
                  <td className="px-4 py-3 font-bold">{formatPeso(c.total_purchases)}</td>
                  <td className="px-4 py-3"><StatusBadge status={Number(c.is_active) ? 'Active' : 'Inactive'} /></td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button type="button" onClick={() => openDetails(c.id)} className="text-xs font-bold text-neutral-700 hover:underline inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" /> View
                    </button>
                    <button type="button" onClick={() => setEditCust({ ...c })} className="text-xs font-bold text-maroon-700 hover:underline inline-flex items-center gap-1">
                      <Edit className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button type="button" onClick={() => toggleActive(c)} className="text-xs font-bold text-amber-700 hover:underline">
                      {Number(c.is_active) ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Details Modal */}
      <Modal isOpen={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.customer?.full_name || 'Customer Details'} maxWidth="max-w-2xl">
        {detail && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl bg-cream-50 border border-cream-200 p-4 grid sm:grid-cols-2 gap-3">
              <div><span className="text-neutral-500">ID:</span> <strong>{detail.customer.customer_code}</strong></div>
              <div><span className="text-neutral-500">Email:</span> <strong>{detail.customer.email}</strong></div>
              <div><span className="text-neutral-500">Contact:</span> <strong>{detail.customer.contact_number}</strong></div>
              <div><span className="text-neutral-500">Total Purchases:</span> <strong>{formatPeso(detail.customer.total_purchases)}</strong></div>
              <div className="sm:col-span-2"><span className="text-neutral-500">Address:</span> <strong>{detail.customer.delivery_address || '—'}</strong></div>
            </div>

            <div>
              <h4 className="font-bold text-maroon-900 mb-2">Order History</h4>
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {detail.orders?.map((o) => (
                  <div key={o.id} className="flex items-center justify-between rounded-xl border border-cream-200 px-3 py-2 text-xs">
                    <div>
                      <span className="font-bold text-maroon-800">{o.order_code}</span> · {o.created_at?.slice(0, 10)}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold">{formatPeso(o.total_amount)}</span>
                      <StatusBadge status={o.order_status} />
                    </div>
                  </div>
                ))}
                {(!detail.orders || detail.orders.length === 0) && <p className="text-xs text-neutral-500">No orders yet.</p>}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={Boolean(editCust)} onClose={() => setEditCust(null)} title="Edit Customer" maxWidth="max-w-md">
        {editCust && (
          <form onSubmit={handleSaveEdit} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Full Name</label>
              <input type="text" value={editCust.full_name} onChange={(e) => setEditCust({ ...editCust, full_name: e.target.value })} className="input-se" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Contact Number</label>
              <input type="text" value={editCust.contact_number} onChange={(e) => setEditCust({ ...editCust, contact_number: e.target.value })} className="input-se" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Delivery Address</label>
              <input type="text" value={editCust.delivery_address || ''} onChange={(e) => setEditCust({ ...editCust, delivery_address: e.target.value })} className="input-se" />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setEditCust(null)} className="btn-outline">Cancel</button>
              <button type="submit" className="btn-maroon">Save Changes</button>
            </div>
          </form>
        )}
      </Modal>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
