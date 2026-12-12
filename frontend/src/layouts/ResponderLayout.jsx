import { NavLink, Outlet } from "react-router-dom";
import {
  Activity,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  LayoutDashboard,
  UserCheck,
} from "lucide-react";
import EmergencyBanner from "../components/EmergencyBanner/EmergencyBanner";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";

export default function ResponderLayout() {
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
      <div className="max-w-7xl w-full mx-auto px-4 lg:px-6 py-6 flex-1 flex flex-col lg:flex-row gap-6">
        <aside className="lg:w-60 shrink-0">
          <div className="rqv-card p-3 space-y-1 sticky top-20">
            <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#239B77] border-b border-[#E2E8F0] mb-1">
              Responder Portal
            </div>
            <NavLink to="/responder" end className={linkClass}>
              <LayoutDashboard className="w-4 h-4" /> Overview
            </NavLink>
            <NavLink to="/responder/new-assignments" className={linkClass}>
              <ClipboardCheck className="w-4 h-4" /> New Assignments
            </NavLink>
            <NavLink to="/responder/active" className={linkClass}>
              <Activity className="w-4 h-4" /> Active Incidents
            </NavLink>
            <NavLink to="/responder/completed" className={linkClass}>
              <CheckCircle2 className="w-4 h-4" /> Completed Tasks
            </NavLink>
            <NavLink to="/responder/notifications" className={linkClass}>
              <Bell className="w-4 h-4" /> Notifications
            </NavLink>
            <NavLink to="/responder/profile" className={linkClass}>
              <UserCheck className="w-4 h-4" /> Profile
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
