import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Tags,
  Users,
  ShoppingBag,
  Receipt,
  Warehouse,
  Truck,
  UserCog,
  BarChart3,
  Activity,
  Settings,
  LogOut,
  Menu,
  X,
  Search,
  Bell,
  ChevronDown,
} from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import LogoutModal from '../components/common/LogoutModal';
import AiAssistantWidget from '../components/common/AiAssistantWidget';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const PAGE_TITLES = {
  '': 'Dashboard Overview',
  products: 'Product Management',
  categories: 'Product Categories',
  customers: 'Customer Management',
  orders: 'Order Management',
  transactions: 'Sales Transactions',
  inventory: 'Inventory & Stock Monitoring',
  suppliers: 'Supplier Management',
  staff: 'Staff & User Management',
  reports: 'Reports & Analytics',
  logs: 'Activity Logs',
  settings: 'System Settings',
};

export default function PortalLayout({ mode = 'admin' }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [alerts, setAlerts] = useState({ lowStock: [], pendingOrders: 0 });

  const isAdmin = mode === 'admin';
  const base = isAdmin ? '/admin' : '/staff-manager';
  const panelLabel = isAdmin ? 'ADMIN PANEL' : 'STAFF & MANAGER PANEL';

  useEffect(() => {
    api
      .get('/dashboard')
      .then((res) => {
        setAlerts({
          lowStock: res.data.lowStockProducts || [],
          pendingOrders: res.data.summary?.pendingOrders || 0,
        });
      })
      .catch(() => {});
  }, [location.pathname]);

  const groups = isAdmin
    ? [
        {
          title: 'Overview',
          items: [{ to: base, label: 'Dashboard', icon: LayoutDashboard, end: true }],
        },
        {
          title: 'Catalog & Stock',
          items: [
            { to: `${base}/products`, label: 'Products', icon: Package },
            { to: `${base}/categories`, label: 'Categories', icon: Tags },
            { to: `${base}/inventory`, label: 'Inventory', icon: Warehouse },
            { to: `${base}/suppliers`, label: 'Suppliers', icon: Truck },
          ],
        },
        {
          title: 'Sales & Customers',
          items: [
            { to: `${base}/orders`, label: 'Orders', icon: ShoppingBag },
            { to: `${base}/transactions`, label: 'Transactions', icon: Receipt },
            { to: `${base}/customers`, label: 'Customers', icon: Users },
          ],
        },
        {
          title: 'Administration',
          items: [
            { to: `${base}/staff`, label: 'Staff & Users', icon: UserCog },
            { to: `${base}/reports`, label: 'Reports & Analytics', icon: BarChart3 },
            { to: `${base}/logs`, label: 'Activity Logs', icon: Activity },
            { to: `${base}/settings`, label: 'System Settings', icon: Settings },
          ],
        },
      ]
    : [
        {
          title: 'Overview',
          items: [{ to: base, label: 'Dashboard', icon: LayoutDashboard, end: true }],
        },
        {
          title: 'Catalog & Stock',
          items: [
            { to: `${base}/products`, label: 'Products', icon: Package },
            { to: `${base}/categories`, label: 'Categories', icon: Tags },
            { to: `${base}/inventory`, label: 'Inventory', icon: Warehouse },
            { to: `${base}/suppliers`, label: 'Suppliers', icon: Truck },
          ],
        },
        {
          title: 'Sales & Operations',
          items: [
            { to: `${base}/orders`, label: 'Orders', icon: ShoppingBag },
            { to: `${base}/transactions`, label: 'Transactions', icon: Receipt },
            { to: `${base}/customers`, label: 'Customers', icon: Users },
            { to: `${base}/reports`, label: 'Reports & Analytics', icon: BarChart3 },
          ],
        },
      ];

  const segment = location.pathname.replace(base, '').replace(/^\/+/, '').split('/')[0] || '';
  const currentTitle = PAGE_TITLES[segment] || 'Dashboard Overview';
  const totalNotifs = alerts.lowStock.length + (alerts.pendingOrders > 0 ? 1 : 0);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    if (!quickSearch.trim()) return;
    navigate(`${base}/products`);
  };

  return (
    <div className="min-h-screen flex bg-cream-50 text-charcoal">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Dark Maroon (#650D12) Collapsible Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-64 flex flex-col bg-maroon-700 text-white shadow-xl transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="space-y-2">
            <BrandLogo light subtitle="PHILIPPINE SPORTS GEAR" />
            <span className="inline-block rounded-md bg-phgold-400 px-2.5 py-0.5 text-[10px] font-extrabold tracking-widest text-charcoal">
              {panelLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-white/80 hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {groups.map((grp) => (
            <div key={grp.title} className="space-y-1">
              <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-white/50">
                {grp.title}
              </p>
              {grp.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                        isActive
                          ? 'bg-phgold-400 text-charcoal shadow-sm'
                          : 'text-white/90 hover:bg-maroon-600 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User Profile & Logout at Bottom */}
        <div className="border-t border-white/15 p-3.5 space-y-2 bg-maroon-800/60">
          <div className="flex items-center gap-3 px-2 py-1">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-phgold-400 text-xs font-extrabold text-charcoal">
              {user?.full_name?.slice(0, 2).toUpperCase() || 'SE'}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">{user?.full_name}</p>
              <p className="truncate text-[11px] uppercase text-phgold-400 font-semibold">{user?.role}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-semibold text-white/90 hover:bg-maroon-600 transition"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-64">
        {/* White Top Navigation Bar */}
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-cream-200 bg-white px-4 sm:px-8 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-cream-200 p-2 text-charcoal hover:bg-cream-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-maroon-600">
                SPORTS EQUIPMENT / {currentTitle}
              </p>
              <h2 className="font-display text-lg font-bold text-charcoal">{currentTitle}</h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <form onSubmit={handleQuickSearch} className="hidden md:block relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Quick search catalog..."
                className="input-se pl-9 py-2 w-56 text-xs"
              />
            </form>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                className="relative rounded-xl border border-cream-200 bg-white p-2.5 text-charcoal hover:bg-cream-100"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {totalNotifs > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-maroon-600 text-[10px] font-bold text-white">
                    {totalNotifs}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-cream-200 bg-white p-4 shadow-xl space-y-3 z-50">
                  <p className="text-xs font-extrabold uppercase text-maroon-700">Alerts & Notifications</p>
                  {alerts.pendingOrders > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate(`${base}/orders`);
                      }}
                      className="w-full rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-left text-xs hover:bg-amber-100"
                    >
                      <p className="font-bold text-amber-900">{alerts.pendingOrders} Pending Order(s)</p>
                      <p className="text-amber-700">Click to review customer orders</p>
                    </button>
                  )}
                  {alerts.lowStock.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate(`${base}/inventory?status=Low Stock`);
                      }}
                      className="w-full rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-left text-xs hover:bg-rose-100"
                    >
                      <p className="font-bold text-rose-900">Low Stock: {item.name}</p>
                      <p className="text-rose-700">Remaining: {item.quantity_on_hand} {item.unit}</p>
                    </button>
                  ))}
                  {totalNotifs === 0 && (
                    <p className="text-xs text-neutral-500">All caught up! No urgent alerts.</p>
                  )}
                </div>
              )}
            </div>

            {/* User Avatar & Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl border border-cream-200 bg-white px-2.5 py-1.5 hover:bg-cream-100"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-maroon-700 text-xs font-bold text-phgold-400">
                  {user?.full_name?.slice(0, 2).toUpperCase() || 'SE'}
                </span>
                <span className="hidden sm:block text-xs font-bold text-charcoal">{user?.full_name}</span>
                <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-2xl border border-cream-200 bg-white p-2 shadow-xl z-50 text-xs">
                  <div className="px-3 py-2 border-b border-cream-200">
                    <p className="font-bold text-charcoal">{user?.full_name}</p>
                    <p className="text-neutral-500 uppercase">{user?.role}</p>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate(`${base}/settings`);
                      }}
                      className="w-full rounded-xl px-3 py-2 text-left font-semibold hover:bg-cream-100"
                    >
                      System Settings
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setLogoutOpen(true);
                    }}
                    className="w-full rounded-xl px-3 py-2 text-left font-semibold text-maroon-600 hover:bg-maroon-50"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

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
