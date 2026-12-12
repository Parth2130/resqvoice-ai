import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";
import ProtectedRoute from "./components/ProtectedRoute";

import PublicLayout from "./layouts/PublicLayout";
import CitizenLayout from "./layouts/CitizenLayout";
import AdminLayout from "./layouts/AdminLayout";
import ResponderLayout from "./layouts/ResponderLayout";

import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import DisasterMap from "./pages/DisasterMap";
import EmergencyReport from "./pages/EmergencyReport";
import SOS from "./pages/SOS";
import AIAssistantPage from "./pages/AIAssistantPage";
import SafetyGuide from "./pages/SafetyGuide";
import Resources from "./pages/Resources";
import About from "./pages/About";
import Login from "./pages/Login";
import Register from "./pages/Register";

import CitizenDashboard from "./citizen/CitizenDashboard";
import MyIncidents from "./citizen/MyIncidents";
import IncidentTracking from "./citizen/IncidentTracking";
import CitizenProfile from "./citizen/CitizenProfile";

import AdminDashboard from "./admin/AdminDashboard";
import IncidentManagement from "./admin/IncidentManagement";
import IncidentDetails from "./admin/IncidentDetails";
import AssignmentManagement from "./admin/AssignmentManagement";
import ResponderManagement from "./admin/ResponderManagement";
import ResourceManagement from "./admin/ResourceManagement";
import AuditLogs from "./admin/AuditLogs";

import ResponderDashboard from "./responder/ResponderDashboard";
import MyAssignments from "./responder/MyAssignments";
import AssignmentDetails from "./responder/AssignmentDetails";
import ResponderProfile from "./responder/ResponderProfile";

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/map" element={<DisasterMap />} />
              <Route path="/report" element={<EmergencyReport />} />
              <Route path="/sos" element={<SOS />} />
              <Route path="/ai-assistant" element={<AIAssistantPage />} />
              <Route path="/safety-guide" element={<SafetyGuide />} />
              <Route path="/resources" element={<Resources />} />
              <Route path="/about" element={<About />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>

            {/* Citizen Portal */}
            <Route
              path="/citizen"
              element={
                <ProtectedRoute allowedRoles={["CITIZEN", "ADMIN"]}>
                  <CitizenLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<CitizenDashboard />} />
              <Route path="incidents" element={<MyIncidents />} />
              <Route path="incidents/:id" element={<IncidentTracking />} />
              <Route path="profile" element={<CitizenProfile />} />
            </Route>

            {/* Admin / Command Centre Portal */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["ADMIN"]}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="incidents" element={<IncidentManagement />} />
              <Route path="incidents/:id" element={<IncidentDetails />} />
              <Route path="assignments" element={<AssignmentManagement />} />
              <Route path="responders" element={<ResponderManagement />} />
              <Route path="resources" element={<ResourceManagement />} />
              <Route path="audit-logs" element={<AuditLogs />} />
            </Route>

            {/* Responder Portal */}
            <Route
              path="/responder"
              element={
                <ProtectedRoute allowedRoles={["RESPONDER", "ADMIN"]}>
                  <ResponderLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<ResponderDashboard />} />
              <Route path="assignments" element={<MyAssignments />} />
              <Route path="assignments/:id" element={<AssignmentDetails />} />
              <Route path="profile" element={<ResponderProfile />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  );
}
