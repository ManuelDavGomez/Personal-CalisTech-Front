import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = () => {
  const location = useLocation();
  const { user, loading, error } = useAuth();

  if (loading) {
    return <p className="p-8 text-center text-(--subtext-color)">Validando sesión...</p>;
  }

  if (error) {
    return <p className="p-8 text-center text-red-300" role="alert">{error}</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const isAdmin = user.role?.toLowerCase() === "admin";
  const isAdminPath =
    location.pathname === "/admin" || location.pathname.startsWith("/admin/");
  const isDashboardPath =
    location.pathname === "/dashboard" ||
    location.pathname.startsWith("/dashboard/");

  if (isAdminPath && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  if (isDashboardPath && isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
