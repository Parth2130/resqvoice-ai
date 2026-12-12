import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Bell,
  Globe,
  LogOut,
  Menu,
  Radio,
  Shield,
  ShieldAlert,
  User,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { useNotifications } from "../../context/NotificationContext";
import { LANGUAGES } from "../../utils/i18n";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  const portalPath =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "RESPONDER"
      ? "/responder"
      : "/citizen";

  const portalLabel =
    user?.role === "ADMIN"
      ? "Command Centre"
      : user?.role === "RESPONDER"
      ? "Responder Portal"
      : "Citizen Portal";

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate("/");
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
      isActive
        ? "bg-[#EBF4FC] text-[#1E73BE]"
        : "text-[#263445] hover:text-[#1E73BE] hover:bg-[#F4F8FC]"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
      <div className="max-w-[1440px] mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-[#1E73BE] text-white flex items-center justify-center shadow-sm">
            <Shield className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-display font-extrabold text-base text-[#123B66] tracking-tight">
                ResQVoice AI
              </span>
              <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#EBF4FC] text-[#1E73BE]">
                PUBLIC SAFETY
              </span>
            </div>
            <p className="text-[10px] text-[#718096] font-medium hidden sm:block">
              Detect Faster. Respond Smarter. Save Lives.
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden xl:flex items-center gap-1" aria-label="Main navigation">
          <NavLink to="/" end className={navLinkClass}>
            {t.nav.home}
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            {t.nav.about}
          </NavLink>
          <NavLink to="/features" className={navLinkClass}>
            {t.nav.features}
          </NavLink>
          <NavLink to="/how-it-works" className={navLinkClass}>
            {t.nav.howItWorks}
          </NavLink>
          <NavLink to="/awareness" className={navLinkClass}>
            {t.nav.awareness}
          </NavLink>
          <NavLink to="/contact" className={navLinkClass}>
            {t.nav.contact}
          </NavLink>
          <NavLink to="/map" className={navLinkClass}>
            {t.nav.map}
          </NavLink>
        </nav>

        {/* Right Controls */}
        <div className="hidden xl:flex items-center gap-2 shrink-0">
          {/* Language selector */}
          <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2E8F0] bg-[#F4F8FC]">
            <Globe className="w-3.5 h-3.5 text-[#1E73BE]" />
            <select
              aria-label="Select Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-transparent text-xs font-semibold text-[#263445] outline-none cursor-pointer"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label} ({l.native})
                </option>
              ))}
            </select>
          </div>

          <NavLink
            to="/report"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#E63946] hover:bg-[#C92A37] transition-colors whitespace-nowrap shadow-sm"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            {t.nav.reportEmergency}
          </NavLink>

          <NavLink
            to="/sos"
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                isActive
                  ? "bg-[#E63946] text-white"
                  : "bg-[#FEF2F2] text-[#E63946] border border-[#E63946]/30 hover:bg-[#FEE2E2]"
              }`
            }
          >
            <span className="w-2 h-2 rounded-full bg-[#E63946] animate-pulse" />
            {t.nav.sos}
          </NavLink>

          {user ? (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Notifications"
                  className="relative p-2 rounded-lg border border-[#E2E8F0] hover:bg-[#F4F8FC] text-[#263445]"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#E63946] text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E2E8F0] rounded-2xl shadow-soft p-3 z-50">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E2E8F0]">
                      <span className="text-xs font-bold text-[#123B66]">
                        Live Notifications ({unreadCount})
                      </span>
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-[11px] font-semibold text-[#1E73BE] hover:underline"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-64 overflow-y-auto space-y-2">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-[#718096] py-4 text-center">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => markRead(n.id)}
                            className={`w-full text-left p-2.5 rounded-xl border text-xs transition-colors ${
                              n.is_read
                                ? "bg-[#F4F8FC] border-[#E2E8F0] text-[#718096]"
                                : "bg-[#EBF4FC] border-[#1E73BE]/30 text-[#263445]"
                            }`}
                          >
                            <div className="font-bold text-[#123B66]">{n.title}</div>
                            <div className="mt-0.5 line-clamp-2">{n.message}</div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link
                to={portalPath}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#1E73BE] text-white hover:bg-[#175C99] transition-colors"
              >
                <User className="w-3.5 h-3.5" />
                {portalLabel}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="p-2 rounded-lg border border-[#E2E8F0] text-[#718096] hover:text-[#E63946] hover:border-[#E63946]/30"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#123B66] border border-[#E2E8F0] hover:border-[#1E73BE] hover:text-[#1E73BE]"
              >
                {t.nav.login}
              </Link>
              <Link
                to="/register"
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#1E73BE] hover:bg-[#175C99]"
              >
                {t.nav.register}
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="xl:hidden p-2 rounded-lg border border-[#E2E8F0] text-[#123B66]"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="xl:hidden bg-white border-t border-[#E2E8F0] px-4 py-4 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
            <span className="text-xs font-semibold text-[#718096]">Language</span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#263445]"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label} ({l.native})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>
              {t.nav.home}
            </NavLink>
            <NavLink to="/about" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              {t.nav.about}
            </NavLink>
            <NavLink to="/features" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              {t.nav.features}
            </NavLink>
            <NavLink to="/how-it-works" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              {t.nav.howItWorks}
            </NavLink>
            <NavLink to="/awareness" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              {t.nav.awareness}
            </NavLink>
            <NavLink to="/contact" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              {t.nav.contact}
            </NavLink>
            <NavLink to="/map" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              {t.nav.map}
            </NavLink>
            <NavLink to="/resources" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              {t.nav.resources}
            </NavLink>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Link
              to="/report"
              onClick={() => setMobileOpen(false)}
              className="rqv-btn-danger !py-2 !text-xs text-center"
            >
              <ShieldAlert className="w-3.5 h-3.5" /> {t.nav.reportEmergency}
            </Link>
            <Link
              to="/sos"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold bg-[#FEF2F2] text-[#E63946] border border-[#E63946]/30"
            >
              <Radio className="w-3.5 h-3.5" /> {t.nav.sos}
            </Link>
          </div>
          <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
            {user ? (
              <>
                <Link
                  to={portalPath}
                  onClick={() => setMobileOpen(false)}
                  className="rqv-btn-primary !py-2 !text-xs flex-1"
                >
                  {portalLabel}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rqv-btn-outline !py-2 !text-xs"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rqv-btn-outline !py-2 !text-xs flex-1 text-center"
                >
                  {t.nav.login}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rqv-btn-primary !py-2 !text-xs flex-1 text-center"
                >
                  {t.nav.register}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
