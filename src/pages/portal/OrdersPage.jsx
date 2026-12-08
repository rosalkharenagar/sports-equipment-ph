import { useEffect, useState } from 'react';
import { Search, Eye, XCircle } from 'lucide-react';
import { api, formatPeso, getErrorMessage, resolveImage } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import Toast from '../../components/common/Toast';

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Preparing', 'Ready for Pickup', 'Out for Delivery', 'Completed', 'Cancelled'];
const PAYMENT_STATUSES = ['Unpaid', 'Paid', 'Partially Paid', 'Refunded'];

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [date, setDate] = useState('');
  const [detail, setDetail] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const load = async () => {
    const { data } = await api.get('/orders', {
      params: { search, orderStatus: orderStatus || undefined, paymentStatus: paymentStatus || undefined, date: date || undefined },
    });
    setOrders(data.orders || []);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, orderStatus, paymentStatus, date]);

  const openDetails = async (id) => {
    const { data } = await api.get(`/orders?id=${id}`);
    setDetail(data.order);
  };

  const handleUpdate = async (id, patch) => {
    try {
      const { data } = await api.put('/orders', { id, ...patch });
      notify(data.message);
      if (detail?.id === id) setDetail(data.order);
      load();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    await handleUpdate(cancelTarget.id, { order_status: 'Cancelled' });
    setCancelTarget(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-maroon-900">Order Management</h1>
        <p className="text-xs text-neutral-500">Review customer orders, update fulfillment & payment status, and manage cancellations.</p>
      </div>

      <div className="card-se p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order ID or customer..." className="input-se pl-9" />
        </div>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-se w-44" />
        <select value={orderStatus} onChange={(e) => setOrderStatus(e.target.value)} className="input-se w-44">
          <option value="">All Order Statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="input-se w-44">
          <option value="">All Payment Statuses</option>
          {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="card-se overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-100 text-xs font-bold uppercase text-neutral-600">
              <tr>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Order Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-cream-50">
                  <td className="px-4 py-3 font-bold text-maroon-800">{o.order_code}</td>
                  <td className="px-4 py-3">{o.customer_name}</td>
                  <td className="px-4 py-3 text-xs text-neutral-600">{o.created_at?.slice(0, 10)}</td>
                  <td className="px-4 py-3">{o.total_items}</td>
                  <td className="px-4 py-3 font-bold">{formatPeso(o.total_amount)}</td>
                  <td className="px-4 py-3">
                    <div className="space-y-1">
                      <span className="block text-xs text-neutral-600">{o.payment_method}</span>
                      <StatusBadge status={o.payment_status} />
                    </div>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={o.order_status} /></td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button type="button" onClick={() => openDetails(o.id)} className="btn-outline py-1 px-2.5 text-xs">
                      <Eye className="h-3.5 w-3.5" /> View
                    </button>
                    {o.order_status !== 'Cancelled' && (
                      <button type="button" onClick={() => setCancelTarget(o)} className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50">
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Details Modal */}
      <Modal isOpen={Boolean(detail)} onClose={() => setDetail(null)} title={`Order ${detail?.order_code || ''}`} maxWidth="max-w-2xl">
        {detail && (
          <div className="space-y-4 text-sm">
            <div className="grid sm:grid-cols-2 gap-3 rounded-xl bg-cream-50 border border-cream-200 p-4">
              <div>
                <p className="text-xs text-neutral-500">Customer</p>
                <p className="font-bold">{detail.customer_name}</p>
                <p className="text-xs text-neutral-600">{detail.contact_number} · {detail.customer_email}</p>
              </div>
              <div>
                <p className="text-xs text-neutral-500">{detail.fulfillment_type}</p>
                <p className="font-semibold text-xs mt-0.5">{detail.delivery_address}</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Update Order Status</label>
                <select
                  value={detail.order_status}
                  onChange={(e) => handleUpdate(detail.id, { order_status: e.target.value })}
                  className="input-se"
                >
                  {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Update Payment Status</label>
                <select
                  value={detail.payment_status}
                  onChange={(e) => handleUpdate(detail.id, { payment_status: e.target.value })}
                  className="input-se"
                >
                  {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div className="space-y-2 border-t border-cream-200 pt-3">
              {detail.items?.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-xs border-b border-cream-200 pb-2">
                  <div className="flex items-center gap-2.5">
                    <img src={resolveImage(item.image_url)} alt={item.product_name} className="h-9 w-9 rounded bg-cream-50 object-contain p-0.5" />
                    <div>
                      <p className="font-bold">{item.product_name}</p>
                      <p className="text-neutral-500">{item.quantity} × {formatPeso(item.unit_price)}</p>
                    </div>
                  </div>
                  <span className="font-bold">{formatPeso(item.subtotal)}</span>
                </div>
              ))}
            </div>

            <div className="text-right space-y-1">
              <p className="text-xs text-neutral-600">Subtotal: {formatPeso(detail.subtotal)} | Delivery Fee: {formatPeso(detail.delivery_fee)}</p>
              <p className="text-lg font-extrabold text-maroon-800">Total: {formatPeso(detail.total_amount)}</p>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Order Confirmation */}
      <Modal isOpen={Boolean(cancelTarget)} onClose={() => setCancelTarget(null)} title="Cancel Order" maxWidth="max-w-md">
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <XCircle className="h-6 w-6 text-rose-600 shrink-0" />
            <p className="text-sm text-neutral-700">
              Cancel order <strong>{cancelTarget?.order_code}</strong>? Any deducted product stock will be automatically restored.
            </p>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setCancelTarget(null)} className="btn-outline">Keep Order</button>
            <button type="button" onClick={handleConfirmCancel} className="btn-maroon">Confirm Cancel</button>
          </div>
        </div>
      </Modal>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
