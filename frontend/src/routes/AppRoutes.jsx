import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AppLayout from "../components/layout/AppLayout";
import Dashboard from "../pages/Dashboard";
import AIAssistant from "../pages/AIAssistant";
import Cases from "../pages/Cases";
import Documents from "../pages/Documents";
import DocGenerator from "../pages/DocGenerator";
import Lawyers from "../pages/Lawyers";
import Hearings from "../pages/Hearings";
import Notifications from "../pages/Notifications";
import Profile from "../pages/Profile";
import Requests from "../pages/Requests";
import Clients from "../pages/Clients";
import Messages from "../pages/Messages";
import AdminDashboard from "../pages/AdminDashboard";
import NearbyLegalResources from "../pages/NearbyLegalResources";

function DashboardHome() {
  const { user } = useAuth();
  return user?.role === "ADMIN" ? <Navigate to="/app/admin" replace /> : <Dashboard />;
}

function RoleRoute({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  return user.role === role ? children : <Navigate to="/app/dashboard" replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/app/dashboard" replace />} />
      <Route path="/app" element={<AppLayout />}>
        <Route index element={<Navigate to="/app/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardHome />} />
        <Route path="admin" element={<RoleRoute role="ADMIN"><AdminDashboard /></RoleRoute>} />
        <Route path="admin/:section" element={<RoleRoute role="ADMIN"><AdminDashboard /></RoleRoute>} />
        <Route path="generator" element={<RoleRoute role="CITIZEN"><DocGenerator /></RoleRoute>} />
        <Route path="ai" element={<RoleRoute role="CITIZEN"><AIAssistant /></RoleRoute>} />
        <Route path="cases" element={<Cases />} />
        <Route path="documents" element={<Documents />} />
        <Route path="lawyers" element={<RoleRoute role="CITIZEN"><Lawyers /></RoleRoute>} />
        <Route path="resources" element={<RoleRoute role="CITIZEN"><NearbyLegalResources /></RoleRoute>} />
        <Route path="hearings" element={<Hearings />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="profile" element={<Profile />} />
        <Route path="requests" element={<RoleRoute role="LAWYER"><Requests /></RoleRoute>} />
        <Route path="clients" element={<RoleRoute role="LAWYER"><Clients /></RoleRoute>} />
        <Route path="messages" element={<Messages />} />
      </Route>
      <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
    </Routes>
  );
}
