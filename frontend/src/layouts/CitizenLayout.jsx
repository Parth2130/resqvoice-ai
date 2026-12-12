import { NavLink, Outlet } from "react-router-dom";
import { FileText, Globe, LayoutDashboard, Radio, ShieldAlert, User } from "lucide-react";
import EmergencyBanner from "../components/EmergencyBanner/EmergencyBanner";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";
import AIAssistantWidget from "../components/AIChat/AIAssistantWidget";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { LANGUAGES } from "../utils/i18n";

export default function CitizenLayout() {
  const { user } = useAuth();
  const { language, setLanguage } = useLanguage();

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
        <aside className="lg:w-64 shrink-0">
          <div className="rqv-card p-3 space-y-1.5 sticky top-20">
            <div className="px-3 py-2 border-b border-[#E2E8F0] mb-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E73BE]">
                Citizen Portal
              </div>
              <div className="text-xs font-bold text-[#123B66] truncate mt-0.5">
                {user?.full_name || "Citizen"}
              </div>
            </div>
            <NavLink to="/citizen" end className={linkClass}>
              <LayoutDashboard className="w-4 h-4" /> Dashboard
            </NavLink>
            <NavLink to="/citizen/incidents" className={linkClass}>
              <FileText className="w-4 h-4" /> My Reports
            </NavLink>
            <NavLink to="/report" className={linkClass}>
              <ShieldAlert className="w-4 h-4" /> Report Emergency
            </NavLink>
            <NavLink to="/sos" className={linkClass}>
              <Radio className="w-4 h-4 text-[#E63946]" /> SOS Distress
            </NavLink>
            <NavLink to="/citizen/profile" className={linkClass}>
              <User className="w-4 h-4" /> Profile & Settings
            </NavLink>

            <div className="pt-2 mt-2 border-t border-[#E2E8F0] px-2">
              <label className="text-[10px] font-bold uppercase text-[#718096] flex items-center gap-1 mb-1">
                <Globe className="w-3 h-3 text-[#1E73BE]" /> Interface Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold bg-[#F4F8FC]"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label} ({l.native})
                  </option>
                ))}
              </select>
            </div>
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
