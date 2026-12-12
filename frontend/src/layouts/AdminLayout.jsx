import { NavLink, Outlet } from "react-router-dom";
import {
  ClipboardList,
  Database,
  History,
  LayoutDashboard,
  ShieldCheck,
  Users,
} from "lucide-react";
import EmergencyBanner from "../components/EmergencyBanner/EmergencyBanner";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";

export default function AdminLayout() {
  const linkClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
      isActive
        ? "bg-[#5278E8] text-white shadow-sm"
        : "text-[#172033] hover:bg-[#EEF2FF] hover:text-[#5278E8]"
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <EmergencyBanner />
      <Navbar />
      <div className="max-w-[1440px] w-full mx-auto px-4 lg:px-6 py-6 flex-1 flex flex-col lg:flex-row gap-6">
        <aside className="lg:w-64 shrink-0">
          <div className="rqv-card p-3 space-y-1 sticky top-20">
            <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#5278E8]">
              Command Centre
            </div>
            <NavLink to="/admin" end className={linkClass}>
              <LayoutDashboard className="w-4 h-4" /> Command Overview
            </NavLink>
            <NavLink to="/admin/incidents" className={linkClass}>
              <ClipboardList className="w-4 h-4" /> Incident Queue
            </NavLink>
            <NavLink to="/admin/assignments" className={linkClass}>
              <ShieldCheck className="w-4 h-4" /> Coordination & Dispatch
            </NavLink>
            <NavLink to="/admin/responders" className={linkClass}>
              <Users className="w-4 h-4" /> Responders
            </NavLink>
            <NavLink to="/admin/resources" className={linkClass}>
              <Database className="w-4 h-4" /> Verified Resources
            </NavLink>
            <NavLink to="/admin/audit-logs" className={linkClass}>
              <History className="w-4 h-4" /> Audit Logs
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
