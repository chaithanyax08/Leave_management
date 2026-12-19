import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import { LoginPage } from "./pages/LoginPage.jsx";
import { AdminSetupPage } from "./pages/AdminSetupPage.jsx";
import { DashboardPage } from "./pages/DashboardPage.jsx";
import { LeaveRequestsPage } from "./pages/LeaveRequestsPage.jsx";
import { ApplyLeavePage } from "./pages/ApplyLeavePage.jsx";
import { EmployeesPage } from "./pages/EmployeesPage.jsx";
import { AppLayout } from "./components/AppLayout.jsx";
import { LoadingScreen } from "./components/Primitives.jsx";

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role && user.role !== role) return <Navigate to={user.role === "admin" ? "/dashboard" : "/dashboard"} replace />;
  return children;
}

function SignedOutRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  const home = user ? "/dashboard" : "/login";

  return (
    <Routes>
      <Route path="/" element={<Navigate to={home} replace />} />
      <Route path="/login" element={<SignedOutRoute><LoginPage mode="employee" /></SignedOutRoute>} />
      <Route path="/register" element={<SignedOutRoute><LoginPage mode="register" /></SignedOutRoute>} />
      <Route path="/admin/login" element={<SignedOutRoute><LoginPage mode="admin" /></SignedOutRoute>} />
      <Route path="/admin/setup" element={<SignedOutRoute><AdminSetupPage /></SignedOutRoute>} />
      <Route path="/dashboard" element={<ProtectedRoute><AppLayout><DashboardPage /></AppLayout></ProtectedRoute>} />
      <Route path="/leaves" element={<ProtectedRoute role="employee"><AppLayout><LeaveRequestsPage /></AppLayout></ProtectedRoute>} />
      <Route path="/apply" element={<ProtectedRoute role="employee"><AppLayout><ApplyLeavePage /></AppLayout></ProtectedRoute>} />
      <Route path="/requests" element={<ProtectedRoute role="admin"><AppLayout><LeaveRequestsPage admin /></AppLayout></ProtectedRoute>} />
      <Route path="/employees" element={<ProtectedRoute role="admin"><AppLayout><EmployeesPage /></AppLayout></ProtectedRoute>} />
      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes>
  );
}
