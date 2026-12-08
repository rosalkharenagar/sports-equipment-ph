import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ShoppingCart, Package, User, LogOut, Home, Store, Menu, X } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import LogoutModal from '../components/common/LogoutModal';
import AiAssistantWidget from '../components/common/AiAssistantWidget';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function CustomerLayout() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const linkCls = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
      isActive ? 'bg-phgold-400 text-charcoal shadow-sm' : 'text-white/90 hover:bg-maroon-600 hover:text-white'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-cream-50 text-charcoal">
      {/* Dark Maroon Top Navigation Header */}
      <header className="sticky top-0 z-40 bg-maroon-700 text-white shadow-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/shop">
            <BrandLogo light subtitle="PHILIPPINE SPORTS GEAR" />
          </Link>

          <nav className="hidden md:flex items-center gap-1.5">
            <NavLink to="/shop" end className={linkCls}>
              <Home className="h-4 w-4" /> Home
            </NavLink>
            <NavLink to="/products" className={linkCls}>
              <Store className="h-4 w-4" /> Shop Products
            </NavLink>
            <NavLink to="/orders" className={linkCls}>
              <Package className="h-4 w-4" /> My Orders
            </NavLink>
            <NavLink to="/cart" className={linkCls}>
              <ShoppingCart className="h-4 w-4" />
              Cart
              {itemCount > 0 && (
                <span className="ml-0.5 rounded-full bg-white px-2 py-0.5 text-[11px] font-extrabold text-maroon-700">
                  {itemCount}
                </span>
              )}
            </NavLink>
            <NavLink to="/account" className={linkCls}>
              <User className="h-4 w-4" /> My Account
            </NavLink>
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-bold text-white">{user?.full_name}</p>
              <p className="text-[11px] text-phgold-400 font-semibold">Customer Portal</p>
            </div>
            <button
              type="button"
              onClick={() => setLogoutOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-maroon-600 border border-white/20 px-3 py-2 text-xs font-bold text-white hover:bg-maroon-800"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
            <button
              type="button"
              onClick={() => setMobileMenu((v) => !v)}
              className="rounded-xl border border-white/20 p-2 md:hidden"
            >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenu && (
          <div className="border-t border-white/10 bg-maroon-800 px-4 py-3 flex flex-col gap-1.5 md:hidden">
            <NavLink to="/shop" end onClick={() => setMobileMenu(false)} className={linkCls}>Home</NavLink>
            <NavLink to="/products" onClick={() => setMobileMenu(false)} className={linkCls}>Shop Products</NavLink>
            <NavLink to="/orders" onClick={() => setMobileMenu(false)} className={linkCls}>My Orders</NavLink>
            <NavLink to="/cart" onClick={() => setMobileMenu(false)} className={linkCls}>Cart ({itemCount})</NavLink>
            <NavLink to="/account" onClick={() => setMobileMenu(false)} className={linkCls}>My Account</NavLink>
            <button
              type="button"
              onClick={() => {
                setMobileMenu(false);
                setLogoutOpen(true);
              }}
              className="mt-1 flex items-center gap-2 rounded-xl bg-maroon-700 px-3.5 py-2 text-sm font-bold text-phgold-400"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-cream-200 bg-maroon-700 text-white py-8">
        <div className="mx-auto max-w-7xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div>
            <p className="font-display font-bold text-white text-sm">SPORTS EQUIPMENT — PHILIPPINE SPORTS GEAR</p>
            <p className="text-white/80 mt-0.5">
              Para sa Atletang Pinoy · Pickleball, Basketball, Volleyball, Arnis, Sepak Takraw & Fitness Gear.
            </p>
          </div>
          <p className="text-phgold-400 font-bold">Philippine Peso (₱) · GCash · Maya · Cash on Delivery</p>
        </div>
      </footer>

      <LogoutModal
        isOpen={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={() => {
          setLogoutOpen(false);
          logout();
          navigate('/login', { replace: true });
        }}
      />
      <AiAssistantWidget />
    </div>
  );
}
