import { useEffect, useState } from 'react';
import { Search, Eye, Printer } from 'lucide-react';
import { api, formatPeso, getErrorMessage } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import Toast from '../../components/common/Toast';

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [date, setDate] = useState('');
  const [detail, setDetail] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const load = async () => {
    const { data } = await api.get('/transactions', {
      params: { search, paymentMethod: paymentMethod || undefined, paymentStatus: paymentStatus || undefined, date: date || undefined },
    });
    setTransactions(data.transactions || []);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, paymentMethod, paymentStatus, date]);

  const openDetails = async (id) => {
    const { data } = await api.get(`/transactions?id=${id}`);
    setDetail(data.transaction);
  };

  const updateStatus = async (id, status) => {
    try {
      await api.put('/transactions', { id, payment_status: status });
      notify('Transaction payment status updated.');
      if (detail?.id === id) setDetail((prev) => ({ ...prev, payment_status: status }));
      load();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-maroon-900">Transaction Management</h1>
        <p className="text-xs text-neutral-500">Monitor sales transactions, update payment statuses, and print official receipts.</p>
      </div>

      <div className="card-se p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search transaction ID, order ID, customer..." className="input-se pl-9" />
        </div>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-se w-44" />
        <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="input-se w-44">
          <option value="">All Payment Methods</option>
          <option value="Cash on Delivery">Cash on Delivery</option>
          <option value="Cash on Pickup">Cash on Pickup</option>
          <option value="GCash">GCash</option>
          <option value="Maya">Maya</option>
          <option value="Bank Transfer">Bank Transfer</option>
        </select>
        <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="input-se w-44">
          <option value="">All Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Unpaid">Unpaid</option>
          <option value="Partially Paid">Partially Paid</option>
          <option value="Refunded">Refunded</option>
        </select>
      </div>

      <div className="card-se overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-100 text-xs font-bold uppercase text-neutral-600">
              <tr>
                <th className="px-4 py-3">Transaction ID</th>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Subtotal</th>
                <th className="px-4 py-3">Total Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {transactions.map((t) => (
                <tr key={t.id} className="hover:bg-cream-50">
                  <td className="px-4 py-3 font-bold text-maroon-800">{t.transaction_code}</td>
                  <td className="px-4 py-3 font-semibold">{t.order_code}</td>
                  <td className="px-4 py-3">{t.customer_name}</td>
                  <td className="px-4 py-3 text-xs text-neutral-600">{t.transaction_date?.slice(0, 10)}</td>
                  <td className="px-4 py-3 text-xs">{t.payment_method}</td>
                  <td className="px-4 py-3">{formatPeso(t.subtotal)}</td>
                  <td className="px-4 py-3 font-bold">{formatPeso(t.total_amount)}</td>
                  <td className="px-4 py-3"><StatusBadge status={t.payment_status} /></td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => openDetails(t.id)} className="btn-outline py-1 px-2.5 text-xs">
                      <Eye className="h-3.5 w-3.5" /> Receipt / Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={Boolean(detail)} onClose={() => setDetail(null)} title={`Receipt — ${detail?.transaction_code || ''}`} maxWidth="max-w-lg">
        {detail && (
          <div className="space-y-4 text-sm">
            <div className="border-b border-cream-200 pb-3 text-center">
              <p className="text-lg font-extrabold text-maroon-900">SPORTS EQUIPMENT</p>
              <p className="text-xs text-neutral-500">Official Sales Receipt · Philippines</p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs bg-cream-50 p-3 rounded-xl border border-cream-200">
              <div><span className="text-neutral-500">Transaction:</span> <strong>{detail.transaction_code}</strong></div>
              <div><span className="text-neutral-500">Order:</span> <strong>{detail.order_code}</strong></div>
              <div><span className="text-neutral-500">Customer:</span> <strong>{detail.customer_name}</strong></div>
              <div><span className="text-neutral-500">Method:</span> <strong>{detail.payment_method}</strong></div>
            </div>
            <div className="space-y-1.5 border-b border-cream-200 pb-3">
              {detail.items?.map((i) => (
                <div key={i.id} className="flex justify-between text-xs">
                  <span>{i.quantity} × {i.product_name}</span>
                  <strong>{formatPeso(i.subtotal)}</strong>
                </div>
              ))}
            </div>
            <div className="flex justify-between items-center">
              <span className="font-bold">Total Amount</span>
              <span className="text-xl font-extrabold text-maroon-800">{formatPeso(detail.total_amount)}</span>
            </div>
            <div className="no-print flex items-center justify-between gap-3 pt-2 border-t border-cream-200">
              <select
                value={detail.payment_status}
                onChange={(e) => updateStatus(detail.id, e.target.value)}
                className="input-se w-44"
              >
                <option value="Paid">Paid</option>
                <option value="Unpaid">Unpaid</option>
                <option value="Partially Paid">Partially Paid</option>
                <option value="Refunded">Refunded</option>
              </select>
              <button type="button" onClick={() => window.print()} className="btn-maroon">
                <Printer className="h-4 w-4" /> Print Receipt
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
