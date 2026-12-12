import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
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
import Features from "./pages/Features";
import HowItWorks from "./pages/HowItWorks";
import Contact from "./pages/Contact";
import { EmergencyDisclaimer, PrivacyPolicy, TermsConditions } from "./pages/LegalPages";
import Login from "./pages/Login";
import Register from "./pages/Register";

import CitizenDashboard from "./citizen/CitizenDashboard";
import MyIncidents from "./citizen/MyIncidents";
import IncidentTracking from "./citizen/IncidentTracking";
import CitizenProfile from "./citizen/CitizenProfile";

import AdminDashboard from "./admin/AdminDashboard";
import AdminLiveMap from "./admin/AdminLiveMap";
import IncidentManagement from "./admin/IncidentManagement";
import IncidentDetails from "./admin/IncidentDetails";
import VerificationQueue from "./admin/VerificationQueue";
import AdminAIAnalysis from "./admin/AdminAIAnalysis";
import AssignmentManagement from "./admin/AssignmentManagement";
import ResponderManagement from "./admin/ResponderManagement";
import ResourceManagement from "./admin/ResourceManagement";
import { AdminAnalytics, AdminNotifications, AdminSettings } from "./admin/AdminExtras";
import AuditLogs from "./admin/AuditLogs";

import ResponderDashboard from "./responder/ResponderDashboard";
import MyAssignments from "./responder/MyAssignments";
import AssignmentDetails from "./responder/AssignmentDetails";
import ResponderProfile from "./responder/ResponderProfile";

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <NotificationProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/about" element={<About />} />
                <Route path="/features" element={<Features />} />
                <Route path="/how-it-works" element={<HowItWorks />} />
                <Route path="/awareness" element={<SafetyGuide />} />
                <Route path="/safety-guide" element={<SafetyGuide />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<TermsConditions />} />
                <Route path="/disclaimer" element={<EmergencyDisclaimer />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/map" element={<DisasterMap />} />
                <Route path="/report" element={<EmergencyReport />} />
                <Route path="/sos" element={<SOS />} />
                <Route path="/ai-assistant" element={<AIAssistantPage />} />
                <Route path="/resources" element={<Resources />} />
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

              {/* Admin / Command Centre Portal (11 Modules) */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={["ADMIN"]}>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboard />} />
                <Route path="map" element={<AdminLiveMap />} />
                <Route path="incidents" element={<IncidentManagement />} />
                <Route path="incidents/:id" element={<IncidentDetails />} />
                <Route path="verification" element={<VerificationQueue />} />
                <Route path="ai-analysis" element={<AdminAIAnalysis />} />
                <Route path="assignments" element={<AssignmentManagement />} />
                <Route path="responders" element={<ResponderManagement />} />
                <Route path="resources" element={<ResourceManagement />} />
                <Route path="notifications" element={<AdminNotifications />} />
                <Route path="analytics" element={<AdminAnalytics />} />
                <Route path="audit-logs" element={<AuditLogs />} />
                <Route path="settings" element={<AdminSettings />} />
              </Route>

              {/* Responder Portal (6 Modules) */}
              <Route
                path="/responder"
                element={
                  <ProtectedRoute allowedRoles={["RESPONDER", "ADMIN"]}>
                    <ResponderLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<ResponderDashboard />} />
                <Route path="new-assignments" element={<MyAssignments defaultTab="New" />} />
                <Route path="active" element={<MyAssignments defaultTab="Active" />} />
                <Route path="completed" element={<MyAssignments defaultTab="Completed" />} />
                <Route path="assignments" element={<MyAssignments defaultTab="All" />} />
                <Route path="assignments/:id" element={<AssignmentDetails />} />
                <Route path="notifications" element={<AdminNotifications />} />
                <Route path="profile" element={<ResponderProfile />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </NotificationProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
