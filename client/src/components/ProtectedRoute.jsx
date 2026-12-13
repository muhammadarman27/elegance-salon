import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from './ui';

/**
 * Route guard.
 *  - not logged in            -> /login (remembers where the user was heading)
 *  - logged in, wrong role    -> /dashboard
 * Usage: <ProtectedRoute roles={[ROLES.ADMIN]}>...</ProtectedRoute>   or as a layout route.
 */
export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children || <Outlet />;
}
