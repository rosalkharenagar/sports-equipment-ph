import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, ArrowDownCircle, ArrowUpCircle, History } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import Toast from '../../components/common/Toast';

export default function InventoryPage() {
  const [searchParams] = useSearchParams();
  const [inventory, setInventory] = useState([]);
  const [categories, setCategories] = useState([]);
  const [recentMovements, setRecentMovements] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [stockStatus, setStockStatus] = useState(searchParams.get('status') || '');

  const [adjustTarget, setAdjustTarget] = useState(null);
  const [movementType, setMovementType] = useState('Stock In');
  const [qty, setQty] = useState('10');
  const [notes, setNotes] = useState('');
  const [historyTarget, setHistoryTarget] = useState(null);
  const [historyRows, setHistoryRows] = useState([]);
  const [toast, setToast] = useState(null);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const load = async () => {
    const [invRes, catRes] = await Promise.all([
      api.get('/inventory', { params: { search, categoryId: categoryId || undefined, stockStatus: stockStatus || undefined } }),
      api.get('/categories'),
    ]);
    setInventory(invRes.data.inventory || []);
    setRecentMovements(invRes.data.recentMovements || []);
    setCategories(catRes.data.categories || []);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, categoryId, stockStatus]);

  const openAdjust = (item, type) => {
    setAdjustTarget(item);
    setMovementType(type);
    setQty('5');
    setNotes('');
  };

  const handleAdjust = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/inventory', {
        product_id: adjustTarget.id,
        movement_type: movementType,
        quantity: Number(qty),
        notes,
      });
      notify(data.message);
      setAdjustTarget(null);
      load();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  const openHistory = async (item) => {
    setHistoryTarget(item);
    const { data } = await api.get(`/inventory?productId=${item.id}`);
    setHistoryRows(data.movements || []);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-maroon-900">Inventory Management</h1>
        <p className="text-xs text-neutral-500">Monitor stock quantities, reorder alerts, Stock In / Stock Out movements, and batch tracking.</p>
      </div>

      <div className="card-se p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search product, code, batch..." className="input-se pl-9" />
        </div>
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="input-se w-48">
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={stockStatus} onChange={(e) => setStockStatus(e.target.value)} className="input-se w-44">
          <option value="">All Stock Statuses</option>
          <option value="In Stock">In Stock</option>
          <option value="Low Stock">Low Stock</option>
          <option value="Out of Stock">Out of Stock</option>
        </select>
      </div>

      <div className="card-se overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-100 text-xs font-bold uppercase text-neutral-600">
              <tr>
                <th className="px-4 py-3">Product ID</th>
                <th className="px-4 py-3">Product Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Qty on Hand</th>
                <th className="px-4 py-3">Reorder Level</th>
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3">Stock Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {inventory.map((p) => (
                <tr key={p.id} className="hover:bg-cream-50">
                  <td className="px-4 py-3 font-bold text-maroon-800">{p.product_code}</td>
                  <td className="px-4 py-3 font-semibold">{p.name}</td>
                  <td className="px-4 py-3 text-xs">{p.category_name}</td>
                  <td className="px-4 py-3 font-extrabold">{p.quantity_on_hand} {p.unit}</td>
                  <td className="px-4 py-3 text-xs">{p.reorder_level}</td>
                  <td className="px-4 py-3 text-xs">{p.batch_number || '—'}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.stock_status} /></td>
                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    <button type="button" onClick={() => openAdjust(p, 'Stock In')} className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100 inline-flex items-center gap-1">
                      <ArrowDownCircle className="h-3.5 w-3.5" /> Stock In
                    </button>
                    <button type="button" onClick={() => openAdjust(p, 'Stock Out')} className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-bold text-amber-800 hover:bg-amber-100 inline-flex items-center gap-1">
                      <ArrowUpCircle className="h-3.5 w-3.5" /> Stock Out
                    </button>
                    <button type="button" onClick={() => openHistory(p)} className="rounded-lg border border-cream-200 px-2.5 py-1 text-xs font-bold text-neutral-700 hover:bg-cream-100 inline-flex items-center gap-1">
                      <History className="h-3.5 w-3.5" /> History
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Stock Movements */}
      <div className="card-se p-5 space-y-3">
        <h2 className="text-base font-bold text-maroon-900">Recent Stock Movement Log</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream-100 text-neutral-600 uppercase">
              <tr>
                <th className="px-3 py-2">Product</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Change</th>
                <th className="px-3 py-2">Stock Before → After</th>
                <th className="px-3 py-2">Notes</th>
                <th className="px-3 py-2">By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {recentMovements.map((m) => (
                <tr key={m.id}>
                  <td className="px-3 py-2 font-semibold">{m.product_name} ({m.product_code})</td>
                  <td className="px-3 py-2 font-bold text-maroon-800">{m.movement_type}</td>
                  <td className={`px-3 py-2 font-bold ${Number(m.quantity_change) >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {Number(m.quantity_change) >= 0 ? `+${m.quantity_change}` : m.quantity_change}
                  </td>
                  <td className="px-3 py-2">{m.previous_qty} → <strong>{m.new_qty}</strong></td>
                  <td className="px-3 py-2 text-neutral-600">{m.notes || m.reference_code || '—'}</td>
                  <td className="px-3 py-2">{m.performer_name || 'System'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock In / Out Modal */}
      <Modal isOpen={Boolean(adjustTarget)} onClose={() => setAdjustTarget(null)} title={`${movementType} — ${adjustTarget?.name || ''}`} maxWidth="max-w-md">
        <form onSubmit={handleAdjust} className="space-y-4">
          <p className="text-xs text-neutral-600">Current Stock: <strong>{adjustTarget?.quantity_on_hand}</strong> {adjustTarget?.unit}</p>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Quantity</label>
            <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} className="input-se" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Notes</label>
            <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Restock delivery or damaged item" className="input-se" />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setAdjustTarget(null)} className="btn-outline">Cancel</button>
            <button type="submit" className="btn-maroon">Confirm {movementType}</button>
          </div>
        </form>
      </Modal>

      {/* Product History Modal */}
      <Modal isOpen={Boolean(historyTarget)} onClose={() => setHistoryTarget(null)} title={`Stock History — ${historyTarget?.name || ''}`} maxWidth="max-w-xl">
        <div className="space-y-2 max-h-80 overflow-y-auto text-xs">
          {historyRows.map((m) => (
            <div key={m.id} className="flex items-center justify-between rounded-xl border border-cream-200 px-3 py-2">
              <div>
                <p className="font-bold text-maroon-800">{m.movement_type}</p>
                <p className="text-neutral-500">{m.notes || m.reference_code || '—'} · {m.created_at}</p>
              </div>
              <div className="text-right">
                <p className={`font-bold ${Number(m.quantity_change) >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {Number(m.quantity_change) >= 0 ? `+${m.quantity_change}` : m.quantity_change}
                </p>
                <p className="text-neutral-500">{m.previous_qty} → {m.new_qty}</p>
              </div>
            </div>
          ))}
          {historyRows.length === 0 && <p className="text-neutral-500">No stock movements recorded yet.</p>}
        </div>
      </Modal>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
