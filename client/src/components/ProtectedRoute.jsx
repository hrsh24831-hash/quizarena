// Route guard that requires authentication and optionally checks user role

import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getDashboardPath } from "../utils/api";

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();

  // Wait until the initial /api/auth/me check finishes before redirecting
  if (loading) {
    return (
      <div className="py-12 text-center text-slate-600">
        Checking session...
      </div>
    );
  }

  // Redirect to login if the user is not authenticated
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Redirect to the user's own dashboard if their role does not match this route
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  return children;
}

export default ProtectedRoute;
