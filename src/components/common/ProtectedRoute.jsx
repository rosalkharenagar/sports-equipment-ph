import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-50">
        <div className="rounded-2xl border border-cream-200 bg-white px-6 py-4 text-sm font-semibold text-maroon-800 shadow-soft">
          Loading SPORTS EQUIPMENT...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'staff' || user.role === 'manager') return <Navigate to="/staff-manager" replace />;
    return <Navigate to="/shop" replace />;
  }

  return children;
}
