import { NavLink, Outlet } from "react-router-dom";
import {
  BarChart3,
  Bell,
  Bot,
  CheckSquare,
  ClipboardList,
  Database,
  History,
  LayoutDashboard,
  MapPin,
  Settings,
  Users,
} from "lucide-react";
import EmergencyBanner from "../components/EmergencyBanner/EmergencyBanner";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";

export default function AdminLayout() {
  const linkClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
      isActive
        ? "bg-[#1E73BE] text-white shadow-sm"
        : "text-[#263445] hover:bg-[#EBF4FC] hover:text-[#1E73BE]"
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8FC]">
      <EmergencyBanner />
      <Navbar />
      <div className="max-w-[1440px] w-full mx-auto px-4 lg:px-6 py-6 flex-1 flex flex-col lg:flex-row gap-6">
        <aside className="lg:w-64 shrink-0">
          <div className="rqv-card p-3 space-y-1 sticky top-20">
            <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#1E73BE] border-b border-[#E2E8F0] mb-1">
              Command Centre
            </div>
            <NavLink to="/admin" end className={linkClass}>
              <LayoutDashboard className="w-4 h-4" /> Overview
            </NavLink>
            <NavLink to="/admin/map" className={linkClass}>
              <MapPin className="w-4 h-4" /> Live Incident Map
            </NavLink>
            <NavLink to="/admin/incidents" className={linkClass}>
              <ClipboardList className="w-4 h-4" /> Incident Management
            </NavLink>
            <NavLink to="/admin/verification" className={linkClass}>
              <CheckSquare className="w-4 h-4" /> Verification Queue
            </NavLink>
            <NavLink to="/admin/ai-analysis" className={linkClass}>
              <Bot className="w-4 h-4" /> AI Analysis
            </NavLink>
            <NavLink to="/admin/responders" className={linkClass}>
              <Users className="w-4 h-4" /> Responder Management
            </NavLink>
            <NavLink to="/admin/resources" className={linkClass}>
              <Database className="w-4 h-4" /> Resource Management
            </NavLink>
            <NavLink to="/admin/notifications" className={linkClass}>
              <Bell className="w-4 h-4" /> Notifications
            </NavLink>
            <NavLink to="/admin/analytics" className={linkClass}>
              <BarChart3 className="w-4 h-4" /> Analytics
            </NavLink>
            <NavLink to="/admin/audit-logs" className={linkClass}>
              <History className="w-4 h-4" /> Audit Logs
            </NavLink>
            <NavLink to="/admin/settings" className={linkClass}>
              <Settings className="w-4 h-4" /> Settings
            </NavLink>
          </div>
        </aside>
        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
      <Footer />
    </div>
  );
}
