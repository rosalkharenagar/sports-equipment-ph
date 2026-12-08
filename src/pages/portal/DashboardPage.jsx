import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Users, ShoppingBag, Banknote, Warehouse, AlertTriangle, Plus, ArrowRight } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { api, formatPeso } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';

export default function DashboardPage({ base = '/admin' }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [range, setRange] = useState('month');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/dashboard', {
        params: { range, from: range === 'custom' ? from : undefined, to: range === 'custom' ? to : undefined },
      })
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, [range, from, to]);

  const summary = data?.summary || {};

  const cards = [
    { label: 'Total Products', value: summary.totalProducts ?? 0, hint: 'View all 50+ sports items', icon: Package, to: `${base}/products`, color: 'bg-maroon-50 text-maroon-700' },
    { label: 'Total Customers', value: summary.totalCustomers ?? 0, hint: 'Manage customer records', icon: Users, to: `${base}/customers`, color: 'bg-sky-50 text-sky-700' },
    { label: 'Total Orders', value: summary.totalOrders ?? 0, hint: `${summary.pendingOrders ?? 0} pending review`, icon: ShoppingBag, to: `${base}/orders`, color: 'bg-amber-50 text-amber-700' },
    { label: 'Total Sales (₱)', value: formatPeso(summary.totalSales ?? 0), hint: 'Open sales transactions', icon: Banknote, to: `${base}/transactions`, color: 'bg-emerald-50 text-emerald-700' },
    { label: 'Total Inventory', value: `${summary.totalInventory ?? 0} units`, hint: 'Monitor stock levels', icon: Warehouse, to: `${base}/inventory`, color: 'bg-indigo-50 text-indigo-700' },
    { label: 'Low Stock Alerts', value: summary.lowStockCount ?? 0, hint: 'Filter low-stock gear', icon: AlertTriangle, to: `${base}/inventory?status=Low Stock`, color: 'bg-rose-50 text-rose-700' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Banner & Quick Actions */}
      <div className="card-se p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-l-4 border-l-maroon-700">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-maroon-700">
            Welcome back, {user?.full_name}!
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            SPORTS EQUIPMENT — Live Philippine Sports Inventory, Orders & Sales Overview
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => navigate(`${base}/products`)} className="btn-maroon text-xs py-2">
            <Plus className="h-3.5 w-3.5" /> Manage Products
          </button>
          <button type="button" onClick={() => navigate(`${base}/orders`)} className="btn-gold text-xs py-2">
            Process Orders <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => navigate(`${base}/inventory`)} className="btn-outline text-xs py-2">
            Stock Monitoring
          </button>
        </div>
      </div>

      {/* Date Range Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">Performance Filter</p>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'today', label: 'Today' },
            { key: 'week', label: 'This Week' },
            { key: 'month', label: 'This Month' },
            { key: 'custom', label: 'Custom Range' },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setRange(opt.key)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                range === opt.key ? 'bg-maroon-700 text-white shadow-sm' : 'border border-cream-200 bg-white text-charcoal hover:bg-cream-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
          {range === 'custom' && (
            <div className="flex items-center gap-2">
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input-se py-1.5 text-xs w-36" />
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input-se py-1.5 text-xs w-36" />
            </div>
          )}
        </div>
      </div>

      {/* Interactive Statistic Cards with Loading Skeletons */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="card-se p-4 animate-pulse space-y-3">
              <div className="h-10 w-10 rounded-xl bg-cream-100" />
              <div className="h-3 w-20 rounded bg-cream-200" />
              <div className="h-6 w-24 rounded bg-cream-200" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.label}
                type="button"
                onClick={() => navigate(c.to)}
                className="group card-se p-4 text-left hover:-translate-y-1 hover:border-phgold-400 hover:shadow-lg"
              >
                <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110 ${c.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <p className="text-xs font-semibold text-neutral-500">{c.label}</p>
                <p className="mt-1 text-xl font-extrabold text-charcoal">{c.value}</p>
                <p className="mt-1.5 text-[10px] font-bold text-maroon-600 opacity-80 group-hover:opacity-100">
                  {c.hint} →
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-se p-5">
          <h2 className="text-base font-bold text-maroon-700 mb-4">Sales Revenue Trend (₱)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.dailySales || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DDD7" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => formatPeso(val)} />
                <Area type="monotone" dataKey="sales" stroke="#650D12" fill="#8B1015" fillOpacity={0.18} strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-se p-5">
          <h2 className="text-base font-bold text-maroon-700 mb-4">Inventory Stock by Category</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.categoryDistribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DDD7" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="total_stock" name="Units in Stock" fill="#8B1015" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Panels */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card-se p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-maroon-700">Recent Orders</h2>
            <button type="button" onClick={() => navigate(`${base}/orders`)} className="text-xs font-bold text-maroon-600 hover:underline">
              View All
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-maroon-700 text-white uppercase">
                <tr>
                  <th className="px-3 py-2.5">Order ID</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Total</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {(data?.recentOrders || []).map((o) => (
                  <tr key={o.id} className="hover:bg-cream-50">
                    <td className="px-3 py-2.5 font-bold text-maroon-700">{o.order_code}</td>
                    <td className="px-3 py-2.5">{o.customer_name}</td>
                    <td className="px-3 py-2.5 font-semibold">{formatPeso(o.total_amount)}</td>
                    <td className="px-3 py-2.5"><StatusBadge status={o.order_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card-se p-5">
            <h2 className="text-base font-bold text-maroon-700 mb-3">Low Stock Alerts</h2>
            <div className="space-y-2.5">
              {(data?.lowStockProducts || []).map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs">
                  <div>
                    <p className="font-bold text-charcoal">{p.name}</p>
                    <p className="text-neutral-600">{p.product_code} · Reorder at {p.reorder_level}</p>
                  </div>
                  <StatusBadge status={p.stock_status} />
                </div>
              ))}
              {(!data?.lowStockProducts || data.lowStockProducts.length === 0) && (
                <p className="text-xs text-neutral-500">All products have healthy stock levels.</p>
              )}
            </div>
          </div>

          <div className="card-se p-5">
            <h2 className="text-base font-bold text-maroon-700 mb-3">Best-Selling Products</h2>
            <div className="space-y-2">
              {(data?.bestSelling || []).map((b) => (
                <div key={b.product_code} className="flex items-center justify-between text-xs border-b border-cream-200 pb-2">
                  <div>
                    <p className="font-bold text-charcoal">{b.product_name}</p>
                    <p className="text-neutral-500">{b.units_sold} sold</p>
                  </div>
                  <span className="font-bold text-maroon-700">{formatPeso(b.revenue)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
