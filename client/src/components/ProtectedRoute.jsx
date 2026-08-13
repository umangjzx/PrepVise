import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// `adminOnly` routes require an admin. Everything else is candidate-facing by
// default, and admins are redirected to the console instead — an admin account
// has no attempts/streak/bookmarks of its own, so those pages are a dead end
// for it. Pass `allowAdmin` for the few routes both roles legitimately need
// (e.g. Profile, to manage their own name/password).
export default function ProtectedRoute({ children, adminOnly = false, allowAdmin = false }) {
  const { user, loading } = useAuth();

  if (loading) return <p className="page-loading">Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== "admin") return <Navigate to="/dashboard" replace />;
  if (!adminOnly && !allowAdmin && user.role === "admin") return <Navigate to="/admin" replace />;

  return children;
}
