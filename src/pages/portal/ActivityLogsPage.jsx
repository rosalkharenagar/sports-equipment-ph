import { useEffect, useState } from 'react';
import { Search, Activity } from 'lucide-react';
import { api } from '../../services/api';

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');

  useEffect(() => {
    api
      .get('/activity_logs', { params: { search, module: moduleFilter || undefined } })
      .then((res) => setLogs(res.data.logs || []));
  }, [search, moduleFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-maroon-700">System Activity Logs</h1>
        <p className="text-xs text-neutral-500">Audit trail of staff, manager, and administrator actions across modules.</p>
      </div>

      <div className="card-se p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search actor, action, or details..." className="input-se pl-9" />
        </div>
        <select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} className="input-se w-44">
          <option value="">All Modules</option>
          <option value="System">System</option>
          <option value="Inventory">Inventory</option>
          <option value="Orders">Orders</option>
          <option value="Transactions">Transactions</option>
          <option value="Suppliers">Suppliers</option>
        </select>
      </div>

      <div className="card-se overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-maroon-700 text-xs font-bold uppercase text-white">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Module</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-cream-50">
                  <td className="px-4 py-3 text-xs text-neutral-500 whitespace-nowrap">{log.created_at}</td>
                  <td className="px-4 py-3 font-bold text-charcoal">{log.actor_name}</td>
                  <td className="px-4 py-3 uppercase text-xs font-bold text-maroon-600">{log.actor_role}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-cream-100 px-2.5 py-0.5 text-xs font-semibold text-charcoal">
                      <Activity className="h-3 w-3 text-maroon-600" /> {log.module}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold">{log.action}</td>
                  <td className="px-4 py-3 text-xs text-neutral-600">{log.details}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-neutral-500">
                    No activity logs matched your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
