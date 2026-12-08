import { useEffect, useState } from 'react';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Toast from '../../components/common/Toast';

export default function SettingsPage() {
  const { settings, loadSettings } = useAuth();
  const [form, setForm] = useState({ ...settings });
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    setForm({ ...settings });
  }, [settings]);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await api.put('/settings', { settings: form });
      await loadSettings();
      notify('Settings saved successfully.');
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth?action=password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      notify('Admin password updated.');
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-maroon-900">System Settings</h1>
        <p className="text-xs text-neutral-500">Configure Business Profile, Order Delivery Fee, Inventory Alerts, and Account Security.</p>
      </div>

      <form onSubmit={handleSaveSettings} className="card-se p-6 space-y-5">
        <h2 className="text-lg font-bold text-maroon-900">Business, Order & Inventory Settings</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Business Name</label>
            <input type="text" value={form.business_name || ''} onChange={(e) => setForm({ ...form, business_name: e.target.value })} className="input-se" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Contact Number</label>
            <input type="text" value={form.business_phone || ''} onChange={(e) => setForm({ ...form, business_phone: e.target.value })} className="input-se" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Email Address</label>
            <input type="email" value={form.business_email || ''} onChange={(e) => setForm({ ...form, business_email: e.target.value })} className="input-se" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Default Delivery Fee (₱)</label>
            <input type="number" value={form.default_delivery_fee || '100'} onChange={(e) => setForm({ ...form, default_delivery_fee: e.target.value })} className="input-se" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Default Reorder Level</label>
            <input type="number" value={form.default_reorder_level || '5'} onChange={(e) => setForm({ ...form, default_reorder_level: e.target.value })} className="input-se" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Low Stock Notifications</label>
            <select value={form.low_stock_notifications || 'true'} onChange={(e) => setForm({ ...form, low_stock_notifications: e.target.value })} className="input-se">
              <option value="true">Enabled</option>
              <option value="false">Disabled</option>
            </select>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Business Address</label>
          <input type="text" value={form.business_address || ''} onChange={(e) => setForm({ ...form, business_address: e.target.value })} className="input-se" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Business Description</label>
          <textarea rows="2" value={form.business_description || ''} onChange={(e) => setForm({ ...form, business_description: e.target.value })} className="input-se" />
        </div>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => setForm({ ...settings })} className="btn-outline">Cancel</button>
          <button type="submit" className="btn-maroon">Save Changes</button>
        </div>
      </form>

      <form onSubmit={handlePasswordChange} className="card-se p-6 space-y-4">
        <h2 className="text-lg font-bold text-maroon-900">Change Account Password</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Current password" className="input-se" required />
          <input type="password" minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password (min 6 chars)" className="input-se" required />
        </div>
        <button type="submit" className="btn-outline">Update Password</button>
      </form>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
