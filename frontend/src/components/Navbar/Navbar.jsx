import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Activity,
  Bell,
  BookOpen,
  Bot,
  Info,
  LogOut,
  MapPin,
  Menu,
  PhoneCall,
  Radio,
  Shield,
  ShieldAlert,
  User,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useNotifications } from "../../context/NotificationContext";

export default function Navbar() {
  const { user, logout } = useAuth();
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
      ? "Command Portal"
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
        ? "bg-[#EEF2FF] text-[#5278E8]"
        : "text-[#172033] hover:text-[#5278E8] hover:bg-[#F8FAFC]"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E5EAF2]">
      <div className="max-w-[1440px] mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-[#5278E8] text-white flex items-center justify-center shadow-sm">
            <Shield className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-display font-extrabold text-base text-[#172033] tracking-tight">
                ResQVoice AI
              </span>
              <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#EEF2FF] text-[#5278E8]">
                DISASTER OPS
              </span>
            </div>
            <p className="text-[10px] text-[#475569] font-medium hidden sm:block">
              Detect Faster. Respond Smarter. Save Lives.
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden xl:flex items-center gap-1">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/dashboard" className={navLinkClass}>
            <Activity className="w-3.5 h-3.5" />
            Live Dashboard
          </NavLink>
          <NavLink to="/map" className={navLinkClass}>
            <MapPin className="w-3.5 h-3.5" />
            Disaster Map
          </NavLink>
          <NavLink
            to="/report"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#E92335] hover:bg-[#DC3545] transition-colors whitespace-nowrap shadow-sm"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Report Emergency
          </NavLink>
          <NavLink
            to="/sos"
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                isActive
                  ? "bg-[#E92335] text-white"
                  : "bg-[#FEF2F2] text-[#E92335] border border-[#E92335]/20 hover:bg-[#FEE2E2]"
              }`
            }
          >
            <span className="w-2 h-2 rounded-full bg-[#E92335] animate-pulse" />
            SOS
          </NavLink>
          <NavLink to="/ai-assistant" className={navLinkClass}>
            <Bot className="w-3.5 h-3.5 text-[#5278E8]" />
            AI Assistant
          </NavLink>
          <NavLink to="/safety-guide" className={navLinkClass}>
            <BookOpen className="w-3.5 h-3.5" />
            Safety Guide
          </NavLink>
          <NavLink to="/resources" className={navLinkClass}>
            <PhoneCall className="w-3.5 h-3.5" />
            Emergency Resources
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            <Info className="w-3.5 h-3.5" />
            About
          </NavLink>
        </nav>

        {/* Right Controls */}
        <div className="hidden xl:flex items-center gap-2 shrink-0">
          {user ? (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Notifications"
                  className="relative p-2 rounded-lg border border-[#E5EAF2] hover:bg-[#F8FAFC] text-[#172033]"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#E92335] text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E5EAF2] rounded-2xl shadow-soft p-3 z-50">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E5EAF2]">
                      <span className="text-xs font-bold text-[#172033]">
                        Notifications ({unreadCount})
                      </span>
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-[11px] font-semibold text-[#5278E8] hover:underline"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto space-y-2">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-[#475569] py-4 text-center">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 10).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => markRead(n.id)}
                            className={`w-full text-left p-2.5 rounded-xl border text-xs transition-colors ${
                              n.is_read
                                ? "bg-white border-[#E5EAF2] text-[#475569]"
                                : "bg-[#EFF6FF] border-[#60A5FA]/40 text-[#172033]"
                            }`}
                          >
                            <div className="font-semibold">{n.title}</div>
                            <div className="text-[11px] mt-0.5 opacity-90">{n.message}</div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link
                to={portalPath}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEF2FF] text-[#5278E8] font-semibold text-xs hover:bg-[#E0E7FF]"
              >
                <User className="w-3.5 h-3.5" />
                {portalLabel}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E5EAF2] text-xs font-semibold text-[#475569] hover:text-[#E92335] hover:border-[#E92335]/40"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-[#172033] hover:text-[#5278E8] border border-[#E5EAF2]"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#5278E8] hover:bg-[#4165D6] shadow-sm"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="xl:hidden p-2 rounded-lg border border-[#E5EAF2] text-[#172033]"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-[#E5EAF2] bg-white px-4 py-4 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Link to="/" onClick={() => setMobileOpen(false)} className="rqv-btn-outline !py-2 !text-xs">Home</Link>
            <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="rqv-btn-outline !py-2 !text-xs">Live Dashboard</Link>
            <Link to="/map" onClick={() => setMobileOpen(false)} className="rqv-btn-outline !py-2 !text-xs">Disaster Map</Link>
            <Link to="/report" onClick={() => setMobileOpen(false)} className="rqv-btn-danger !py-2 !text-xs">Report Emergency</Link>
            <Link to="/sos" onClick={() => setMobileOpen(false)} className="rqv-btn-outline !py-2 !text-xs !text-[#E92335] !border-[#E92335]/40">
              <Radio className="w-3.5 h-3.5" /> SOS Distress
            </Link>
            <Link to="/ai-assistant" onClick={() => setMobileOpen(false)} className="rqv-btn-outline !py-2 !text-xs">AI Assistant</Link>
            <Link to="/safety-guide" onClick={() => setMobileOpen(false)} className="rqv-btn-outline !py-2 !text-xs">Safety Guide</Link>
            <Link to="/resources" onClick={() => setMobileOpen(false)} className="rqv-btn-outline !py-2 !text-xs">Resources</Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="rqv-btn-outline !py-2 !text-xs col-span-2">About ResQVoice AI</Link>
          </div>
          <div className="pt-2 border-t border-[#E5EAF2] flex items-center gap-2">
            {user ? (
              <>
                <Link to={portalPath} onClick={() => setMobileOpen(false)} className="rqv-btn-primary flex-1 !py-2 !text-xs">
                  {portalLabel}
                </Link>
                <button type="button" onClick={handleLogout} className="rqv-btn-outline !py-2 !text-xs">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="rqv-btn-outline flex-1 !py-2 !text-xs">Login</Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="rqv-btn-primary flex-1 !py-2 !text-xs">Register</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
