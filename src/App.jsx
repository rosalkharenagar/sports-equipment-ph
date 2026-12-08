import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import CustomerLayout from './layouts/CustomerLayout';
import PortalLayout from './layouts/PortalLayout';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import CustomerShopPage from './pages/customer/CustomerShopPage';
import ProductDetailsPage from './pages/customer/ProductDetailsPage';
import CustomerCartPage from './pages/customer/CustomerCartPage';
import CustomerCheckoutPage from './pages/customer/CustomerCheckoutPage';
import CustomerOrdersPage from './pages/customer/CustomerOrdersPage';
import CustomerAccountPage from './pages/customer/CustomerAccountPage';

import DashboardPage from './pages/portal/DashboardPage';
import ProductsPage from './pages/portal/ProductsPage';
import CategoriesPage from './pages/portal/CategoriesPage';
import CustomersPage from './pages/portal/CustomersPage';
import OrdersPage from './pages/portal/OrdersPage';
import TransactionsPage from './pages/portal/TransactionsPage';
import InventoryPage from './pages/portal/InventoryPage';
import SuppliersPage from './pages/portal/SuppliersPage';
import StaffManagementPage from './pages/portal/StaffManagementPage';
import ReportsPage from './pages/portal/ReportsPage';
import ActivityLogsPage from './pages/portal/ActivityLogsPage';
import SettingsPage from './pages/portal/SettingsPage';

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <HashRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Customer Portal */}
            <Route
              element={
                <ProtectedRoute roles={['customer']}>
                  <CustomerLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/shop" element={<CustomerShopPage />} />
              <Route path="/products" element={<CustomerShopPage catalogOnly />} />
              <Route path="/products/:id" element={<ProductDetailsPage />} />
              <Route path="/cart" element={<CustomerCartPage />} />
              <Route path="/checkout" element={<CustomerCheckoutPage />} />
              <Route path="/orders" element={<CustomerOrdersPage />} />
              <Route path="/account" element={<CustomerAccountPage />} />
            </Route>

            {/* Combined Staff & Manager Portal */}
            <Route
              path="/staff-manager"
              element={
                <ProtectedRoute roles={['staff', 'manager']}>
                  <PortalLayout mode="staff_manager" />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage base="/staff-manager" />} />
              <Route path="products" element={<ProductsPage />} />
              <Route path="categories" element={<CategoriesPage base="/staff-manager" />} />
              <Route path="customers" element={<CustomersPage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route path="transactions" element={<TransactionsPage />} />
              <Route path="inventory" element={<InventoryPage />} />
              <Route path="suppliers" element={<SuppliersPage />} />
              <Route path="reports" element={<ReportsPage />} />
            </Route>

            {/* Admin Portal */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['admin']}>
                  <PortalLayout mode="admin" />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage base="/admin" />} />
              <Route path="products" element={<ProductsPage />} />
              <Route path="categories" element={<CategoriesPage base="/admin" />} />
              <Route path="customers" element={<CustomersPage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route path="transactions" element={<TransactionsPage />} />
              <Route path="inventory" element={<InventoryPage />} />
              <Route path="suppliers" element={<SuppliersPage />} />
              <Route path="staff" element={<StaffManagementPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="logs" element={<ActivityLogsPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </HashRouter>
      </CartProvider>
    </AuthProvider>
  );
}
