import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';
import Toast from '../../components/common/Toast';

export default function CustomerAccountPage() {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [deliveryAddress, setDeliveryAddress] = useState(user?.delivery_address || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [toast, setToast] = useState(null);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth?action=profile', { fullName, phone, deliveryAddress });
      await refreshUser();
      notify('Profile updated successfully.');
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth?action=password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      notify('Password updated successfully.');
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <h1 className="text-3xl font-extrabold text-maroon-900">My Account</h1>

      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={handleSaveProfile} className="card-se p-6 space-y-4">
          <h2 className="text-lg font-bold text-maroon-900">Profile Details</h2>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Full Name</label>
            <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-se" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Email</label>
            <input type="email" value={user?.email || ''} disabled className="input-se bg-cream-100" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Contact Number</label>
            <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="input-se" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Delivery Address</label>
            <input type="text" value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} className="input-se" />
          </div>
          <button type="submit" className="btn-maroon w-full">Save Profile</button>
        </form>

        <form onSubmit={handlePassword} className="card-se p-6 space-y-4 h-fit">
          <h2 className="text-lg font-bold text-maroon-900">Change Password</h2>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Current Password</label>
            <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="input-se" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">New Password</label>
            <input type="password" minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="input-se" required />
          </div>
          <button type="submit" className="btn-outline w-full">Update Password</button>
        </form>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
