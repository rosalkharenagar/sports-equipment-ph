import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, ShieldCheck, Trophy, Dumbbell, Loader2 } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../services/api';

const SPORTS_CATEGORIES = [
  {
    key: 'court',
    label: 'Ball & Court Sports',
    icon: Trophy,
    desc: 'Built for Barangay Liga, Palaro, and weekend pickleball & court matches.',
    gear: 'Pickleball, Basketball, Volleyball, Badminton, Tennis',
  },
  {
    key: 'combat',
    label: 'Arnis & Combat',
    icon: ShieldCheck,
    desc: 'Authentic Philippine martial arts & boxing gear engineered for protection.',
    gear: 'Rattan Arnis Sticks, Sepak Takraw, Boxing Gloves, Headgear',
  },
  {
    key: 'fitness',
    label: 'Fitness & Training',
    icon: Dumbbell,
    desc: 'Strength, agility, and conditioning gear for home gyms and athletes.',
    gear: 'Dumbbells, Kettlebells, Yoga Mats, Resistance Bands, Jump Ropes',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');
  const [activeCat, setActiveCat] = useState('court');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your username/email and password.');
      return;
    }

    setLoading(true);
    try {
      const loggedUser = await login({ email, password, role, rememberMe: true });
      if (loggedUser.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (loggedUser.role === 'staff' || loggedUser.role === 'manager') {
        navigate('/staff-manager', { replace: true });
      } else {
        navigate('/shop', { replace: true });
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const highlighted = SPORTS_CATEGORIES.find((c) => c.key === activeCat) || SPORTS_CATEGORIES[0];

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-cream-50">
      {/* Left Section: Sports Background + Dark Maroon Overlay */}
      <div className="relative flex flex-col justify-between bg-gradient-to-br from-maroon-700 via-maroon-600 to-maroon-900 p-8 sm:p-12 lg:p-14 text-white overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-25 mix-blend-luminosity transition-transform duration-700"
          style={{ backgroundImage: "url('/images/login-sports-bg.png')" }}
        />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-phgold-400/15 blur-3xl animate-pulse" />
        <div className="pointer-events-none absolute -left-20 bottom-12 h-64 w-64 rounded-full bg-maroon-500/20 blur-2xl" />

        <div className="relative z-10 space-y-5 animate-fade-in">
          <BrandLogo light subtitle="PHILIPPINE SPORTS GEAR" />
          <span className="inline-block rounded-full border border-phgold-400/50 bg-phgold-400/15 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-phgold-400">
            SPORTS EQUIPMENT BUSINESS MANAGEMENT SYSTEM
          </span>
        </div>

        <div className="relative z-10 my-8 space-y-5 max-w-xl animate-fade-in">
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold leading-tight tracking-tight">
            <span className="text-white">Gear Up.</span>{' '}
            <span className="text-phgold-400">Play Proud.</span>
          </h1>
          <p className="text-sm sm:text-base text-white/90 leading-relaxed">
            Manage your Philippine sports equipment, Pickleball & court gear, inventory, customer orders, and sales in one convenient workspace.
          </p>

          {/* Interactive Sports Category Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            {SPORTS_CATEGORIES.map((item) => {
              const Icon = item.icon;
              const isSelected = activeCat === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onMouseEnter={() => setActiveCat(item.key)}
                  onClick={() => setActiveCat(item.key)}
                  className={`group rounded-xl border p-3.5 text-left backdrop-blur-sm transition-all duration-200 hover:-translate-y-1 ${
                    isSelected
                      ? 'border-phgold-400 bg-white/15 shadow-lg'
                      : 'border-white/20 bg-white/10 hover:border-phgold-400/70'
                  }`}
                >
                  <Icon className="h-4 w-4 text-phgold-400 mb-1.5 transition-transform duration-200 group-hover:scale-110" />
                  <p className="text-xs font-bold leading-snug text-white">{item.label}</p>
                </button>
              );
            })}
          </div>

          {/* Interactive Category Preview Details */}
          <div className="rounded-xl border border-phgold-400/35 bg-black/25 px-4 py-3 text-xs backdrop-blur-sm transition-all duration-200">
            <p className="font-bold text-phgold-400">{highlighted.label}</p>
            <p className="text-white/90 mt-0.5">{highlighted.desc}</p>
            <p className="text-white/75 mt-1 font-medium">Equipment: {highlighted.gear}</p>
          </div>
        </div>

        <p className="relative z-10 text-xs font-medium tracking-wide text-white/80">
          Para sa Atletang Pinoy · Reliable Inventory · Fast Ordering
        </p>
      </div>

      {/* Right Section: Warm Off-White (#F8F6F4) + Centered White Login Card */}
      <div className="flex items-center justify-center bg-cream-50 p-6 sm:p-12">
        <div className="w-full max-w-md rounded-2xl border border-cream-200 bg-white p-8 sm:p-10 shadow-soft space-y-6 animate-fade-in">
          <div className="space-y-1">
            <h2 className="font-display text-3xl font-extrabold text-maroon-700">Welcome Back</h2>
            <p className="text-sm text-neutral-500">Sign in to access your SPORTS EQUIPMENT account.</p>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 animate-fade-in">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-charcoal">
                Select Account Portal
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'customer', label: 'Customer' },
                  { key: 'staff_manager', label: 'Staff / Manager' },
                  { key: 'admin', label: 'Admin' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setRole(opt.key)}
                    className={`rounded-xl border py-2.5 px-2 text-xs font-bold transition-all duration-200 ${
                      role === opt.key
                        ? 'border-maroon-700 bg-maroon-700 text-white shadow-sm ring-2 ring-phgold-400/60'
                        : 'border-cream-200 bg-cream-50 text-charcoal hover:bg-maroon-50 hover:border-maroon-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-charcoal">
                Username or Email
              </label>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email or username"
                className="input-se"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-charcoal">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-se pr-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-maroon-700 transition"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-maroon w-full py-3 text-sm tracking-wide">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
              {loading ? 'SIGNING IN...' : 'LOGIN'}
            </button>
          </form>

          <p className="text-center text-sm text-neutral-600 pt-1">
            New customer?{' '}
            <Link to="/register" className="font-bold text-maroon-700 hover:text-maroon-600 hover:underline">
              Create Customer Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
