import { NavLink, Outlet } from "react-router-dom";
import { FileText, LayoutDashboard, Radio, ShieldAlert, User } from "lucide-react";
import EmergencyBanner from "../components/EmergencyBanner/EmergencyBanner";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";
import AIAssistantWidget from "../components/AIChat/AIAssistantWidget";

export default function CitizenLayout() {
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
      <div className="max-w-7xl w-full mx-auto px-4 lg:px-6 py-6 flex-1 flex flex-col lg:flex-row gap-6">
        <aside className="lg:w-60 shrink-0">
          <div className="rqv-card p-3 space-y-1 sticky top-20">
            <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#475569]">
              Citizen Portal
            </div>
            <NavLink to="/citizen" end className={linkClass}>
              <LayoutDashboard className="w-4 h-4" /> Dashboard
            </NavLink>
            <NavLink to="/citizen/incidents" className={linkClass}>
              <FileText className="w-4 h-4" /> My Incidents
            </NavLink>
            <NavLink to="/report" className={linkClass}>
              <ShieldAlert className="w-4 h-4" /> Report Emergency
            </NavLink>
            <NavLink to="/sos" className={linkClass}>
              <Radio className="w-4 h-4 text-[#E92335]" /> SOS Distress
            </NavLink>
            <NavLink to="/citizen/profile" className={linkClass}>
              <User className="w-4 h-4" /> Profile & Settings
            </NavLink>
          </div>
        </aside>
        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
      <Footer />
      <AIAssistantWidget />
    </div>
  );
}
