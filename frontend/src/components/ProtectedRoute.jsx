import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

function ProtectedRoute({ allowedRoles }) {
  const { auth, authLoading, isAuthenticated } = useAuth();

  if (authLoading) {
    return <div className="auth-loading" role="status">Checking secure session...</div>;
  }
  if (!isAuthenticated) return <Navigate to="/" replace />;
  if (!allowedRoles.includes(auth.role)) return <Navigate to="/unauthorized" replace />;
  return <Outlet />;
}

export default ProtectedRoute;
