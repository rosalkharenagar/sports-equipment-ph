import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../services/api';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await register({ fullName, email, contactNumber, deliveryAddress, password });
      navigate('/shop', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-cream-50 p-6">
      <div className="w-full max-w-md card-se p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <BrandLogo subtitle="CUSTOMER REGISTRATION" />
          <h1 className="font-display text-2xl font-extrabold text-maroon-700 pt-2">Create Customer Account</h1>
          <p className="text-sm text-neutral-500">
            Browse 50+ Philippine sports equipment items, Pickleball gear, and track orders.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-charcoal">Full Name</label>
            <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Juan Dela Cruz" className="input-se" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-charcoal">Email Address</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="juan@gmail.com" className="input-se" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-charcoal">Contact Number</label>
            <input type="text" value={contactNumber} onChange={(e) => setContactNumber(e.target.value)} placeholder="09XXXXXXXXX" className="input-se" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-charcoal">Delivery Address</label>
            <input type="text" value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} placeholder="Street, Barangay, City" className="input-se" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-charcoal">Password</label>
              <input type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 6 chars" className="input-se" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-charcoal">Confirm</label>
              <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter" className="input-se" required />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-maroon w-full py-3">
            <UserPlus className="h-4 w-4" />
            {loading ? 'Creating Account...' : 'Create Customer Account'}
          </button>
        </form>

        <p className="text-center text-sm text-neutral-600">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-maroon-700 hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
