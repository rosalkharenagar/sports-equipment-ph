import { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import { api, formatPeso, resolveImage } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';

const TIMELINE_STEPS = ['Pending', 'Confirmed', 'Preparing', 'Out for Delivery', 'Completed'];

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    api.get('/orders').then((res) => setOrders(res.data.orders || []));
  }, []);

  const openDetails = async (id) => {
    const { data } = await api.get(`/orders?id=${id}`);
    setDetail(data.order);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-maroon-900">My Orders</h1>
        <p className="text-sm text-neutral-500">Track your SPORTS EQUIPMENT order status and view past purchases.</p>
      </div>

      <div className="card-se overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-100 text-xs font-bold uppercase text-neutral-600">
              <tr>
                <th className="px-5 py-3.5">Order ID</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Items</th>
                <th className="px-5 py-3.5">Total Amount</th>
                <th className="px-5 py-3.5">Payment Status</th>
                <th className="px-5 py-3.5">Order Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-cream-50">
                  <td className="px-5 py-3.5 font-bold text-maroon-800">{o.order_code}</td>
                  <td className="px-5 py-3.5 text-neutral-600">{o.created_at?.slice(0, 10)}</td>
                  <td className="px-5 py-3.5">{o.total_items}</td>
                  <td className="px-5 py-3.5 font-bold">{formatPeso(o.total_amount)}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={o.payment_status} /></td>
                  <td className="px-5 py-3.5"><StatusBadge status={o.order_status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    <button type="button" onClick={() => openDetails(o.id)} className="btn-outline py-1.5 px-3 text-xs">
                      <Eye className="h-3.5 w-3.5" /> View Details
                    </button>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-neutral-500">
                    You have not placed any orders yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={Boolean(detail)} onClose={() => setDetail(null)} title={`Order ${detail?.order_code || ''}`} maxWidth="max-w-2xl">
        {detail && (
          <div className="space-y-5">
            {detail.order_status !== 'Cancelled' ? (
              <div className="rounded-xl bg-cream-50 border border-cream-200 p-4">
                <p className="text-xs font-bold uppercase text-neutral-500 mb-3">Order Status Timeline</p>
                <div className="grid grid-cols-5 gap-2 text-center">
                  {TIMELINE_STEPS.map((step, idx) => {
                    const normalized = detail.order_status === 'Ready for Pickup' ? 'Out for Delivery' : detail.order_status;
                    const activeIdx = TIMELINE_STEPS.indexOf(normalized);
                    const done = activeIdx >= idx;
                    return (
                      <div key={step} className="space-y-1">
                        <div className={`mx-auto h-2.5 w-full rounded-full ${done ? 'bg-maroon-700' : 'bg-cream-200'}`} />
                        <p className={`text-[11px] font-semibold ${done ? 'text-maroon-800' : 'text-neutral-400'}`}>
                          {step === 'Out for Delivery' && detail.fulfillment_type === 'Store Pickup' ? 'Ready for Pickup' : step}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm font-semibold text-rose-800">
                This order has been Cancelled.
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3 text-sm bg-cream-50 rounded-xl p-4 border border-cream-200">
              <div>
                <p className="text-xs text-neutral-500">Fulfillment</p>
                <p className="font-bold">{detail.fulfillment_type}</p>
                <p className="text-xs text-neutral-600 mt-0.5">{detail.delivery_address}</p>
              </div>
              <div>
                <p className="text-xs text-neutral-500">Payment</p>
                <p className="font-bold">{detail.payment_method}</p>
                <div className="mt-1"><StatusBadge status={detail.payment_status} /></div>
              </div>
            </div>

            <div className="space-y-2">
              {detail.items?.map((item) => (
                <div key={item.id} className="flex items-center justify-between border-b border-cream-200 pb-2 text-sm">
                  <div className="flex items-center gap-3">
                    <img src={resolveImage(item.image_url)} alt={item.product_name} className="h-10 w-10 rounded-lg object-contain bg-cream-50 p-1" />
                    <div>
                      <p className="font-semibold">{item.product_name}</p>
                      <p className="text-xs text-neutral-500">{item.quantity} × {formatPeso(item.unit_price)}</p>
                    </div>
                  </div>
                  <span className="font-bold">{formatPeso(item.subtotal)}</span>
                </div>
              ))}
            </div>

            <div className="text-right space-y-1 text-sm">
              <p>Subtotal: <strong>{formatPeso(detail.subtotal)}</strong></p>
              <p>Delivery Fee: <strong>{formatPeso(detail.delivery_fee)}</strong></p>
              <p className="text-lg font-extrabold text-maroon-800">Total: {formatPeso(detail.total_amount)}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
