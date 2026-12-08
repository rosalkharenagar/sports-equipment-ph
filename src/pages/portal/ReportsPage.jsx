import { useEffect, useState } from 'react';
import { Download, Printer, BarChart3 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { api, formatPeso } from '../../services/api';

const REPORT_TYPES = [
  { key: 'sales', label: 'Sales Report' },
  { key: 'product_sales', label: 'Product Sales Report' },
  { key: 'inventory', label: 'Inventory Report' },
  { key: 'low_stock', label: 'Low Stock Report' },
  { key: 'customers', label: 'Customer Report' },
  { key: 'orders', label: 'Order Report' },
  { key: 'transactions', label: 'Transaction Report' },
];

export default function ReportsPage() {
  const [type, setType] = useState('sales');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState([]);
  const [report, setReport] = useState(null);

  const load = async () => {
    const { data } = await api.get('/reports', {
      params: { type, from: from || undefined, to: to || undefined, categoryId: categoryId || undefined },
    });
    setReport(data);
  };

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.categories || []));
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const exportCsv = () => {
    if (!report) return;
    let rows = [];
    if (type === 'sales' || type === 'product_sales') rows = report.productSales || [];
    else if (type === 'inventory') rows = report.inventory || [];
    else if (type === 'low_stock') rows = report.lowStock || [];
    else if (type === 'customers') rows = report.customers || [];
    else if (type === 'orders') rows = report.orders || [];
    else if (type === 'transactions') rows = report.transactions || [];

    if (!rows.length) return;
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sports-equipment-${type}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const summary = report?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-extrabold text-maroon-900">Reports & Analytics</h1>
          <p className="text-xs text-neutral-500">Generate, view, export CSV, and print SPORTS EQUIPMENT operational reports.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={exportCsv} className="btn-outline">
            <Download className="h-4 w-4" /> Export CSV
          </button>
          <button type="button" onClick={() => window.print()} className="btn-maroon">
            <Printer className="h-4 w-4" /> Print Report
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card-se p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 no-print">
        <select value={type} onChange={(e) => setType(e.target.value)} className="input-se">
          {REPORT_TYPES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
        </select>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input-se" />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input-se" />
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="input-se">
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button type="button" onClick={load} className="btn-maroon">
          <BarChart3 className="h-4 w-4" /> Generate Report
        </button>
      </div>

      {/* Summary Metrics */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="card-se p-4">
          <p className="text-xs text-neutral-500">Total Sales</p>
          <p className="text-xl font-extrabold text-maroon-800">{formatPeso(summary.totalSales)}</p>
        </div>
        <div className="card-se p-4">
          <p className="text-xs text-neutral-500">Total Orders</p>
          <p className="text-xl font-extrabold">{summary.totalOrders ?? 0}</p>
        </div>
        <div className="card-se p-4">
          <p className="text-xs text-neutral-500">Inventory Valuation</p>
          <p className="text-xl font-extrabold text-emerald-700">{formatPeso(summary.inventoryValuation)}</p>
        </div>
        <div className="card-se p-4">
          <p className="text-xs text-neutral-500">Low Stock Items</p>
          <p className="text-xl font-extrabold text-amber-700">{summary.lowStockCount ?? 0}</p>
        </div>
      </div>

      {/* Sales by Category Chart */}
      <div className="card-se p-5">
        <h2 className="text-base font-bold text-maroon-900 mb-4">Sales Revenue by Category (₱)</h2>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={report?.salesByCategory || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee5dd" />
              <XAxis dataKey="category" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(val) => formatPeso(val)} />
              <Bar dataKey="revenue" name="Revenue" fill="#650D12" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Report Table */}
      <div className="card-se p-5 overflow-x-auto">
        <h3 className="text-base font-bold text-maroon-900 mb-3">
          {REPORT_TYPES.find((r) => r.key === type)?.label} Details
        </h3>
        {(type === 'sales' || type === 'product_sales') && (
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-100 text-xs uppercase text-neutral-600">
              <tr>
                <th className="px-3 py-2.5">Code</th>
                <th className="px-3 py-2.5">Product</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Units Sold</th>
                <th className="px-3 py-2.5">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {(report?.productSales || []).map((row) => (
                <tr key={row.product_code}>
                  <td className="px-3 py-2.5 font-bold text-maroon-800">{row.product_code}</td>
                  <td className="px-3 py-2.5">{row.name}</td>
                  <td className="px-3 py-2.5">{row.category_name}</td>
                  <td className="px-3 py-2.5">{row.units_sold}</td>
                  <td className="px-3 py-2.5 font-bold">{formatPeso(row.total_revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {(type === 'inventory' || type === 'low_stock') && (
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-100 text-xs uppercase text-neutral-600">
              <tr>
                <th className="px-3 py-2.5">Code</th>
                <th className="px-3 py-2.5">Product</th>
                <th className="px-3 py-2.5">Stock</th>
                <th className="px-3 py-2.5">Reorder Level</th>
                <th className="px-3 py-2.5">Valuation</th>
                <th className="px-3 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {((type === 'low_stock' ? report?.lowStock : report?.inventory) || []).map((row) => (
                <tr key={row.id}>
                  <td className="px-3 py-2.5 font-bold text-maroon-800">{row.product_code}</td>
                  <td className="px-3 py-2.5">{row.name}</td>
                  <td className="px-3 py-2.5">{row.quantity_on_hand} {row.unit}</td>
                  <td className="px-3 py-2.5">{row.reorder_level}</td>
                  <td className="px-3 py-2.5 font-bold">{formatPeso(row.inventory_value)}</td>
                  <td className="px-3 py-2.5">{row.stock_status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {type === 'customers' && (
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-100 text-xs uppercase text-neutral-600">
              <tr>
                <th className="px-3 py-2.5">Customer ID</th>
                <th className="px-3 py-2.5">Name</th>
                <th className="px-3 py-2.5">Email</th>
                <th className="px-3 py-2.5">Orders</th>
                <th className="px-3 py-2.5">Total Purchases</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {(report?.customers || []).map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2.5 font-bold text-maroon-800">{c.customer_code}</td>
                  <td className="px-3 py-2.5">{c.full_name}</td>
                  <td className="px-3 py-2.5">{c.email}</td>
                  <td className="px-3 py-2.5">{c.total_orders}</td>
                  <td className="px-3 py-2.5 font-bold">{formatPeso(c.total_purchases)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {(type === 'orders' || type === 'transactions') && (
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-100 text-xs uppercase text-neutral-600">
              <tr>
                <th className="px-3 py-2.5">Code</th>
                <th className="px-3 py-2.5">Customer</th>
                <th className="px-3 py-2.5">Method</th>
                <th className="px-3 py-2.5">Total</th>
                <th className="px-3 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {((type === 'orders' ? report?.orders : report?.transactions) || []).map((row) => (
                <tr key={row.id}>
                  <td className="px-3 py-2.5 font-bold text-maroon-800">{row.transaction_code || row.order_code}</td>
                  <td className="px-3 py-2.5">{row.customer_name}</td>
                  <td className="px-3 py-2.5">{row.payment_method}</td>
                  <td className="px-3 py-2.5 font-bold">{formatPeso(row.total_amount)}</td>
                  <td className="px-3 py-2.5">{row.order_status || row.payment_status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
