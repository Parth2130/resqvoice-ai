import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, KeyRound, Loader2, LogIn, Shield } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getAuthConfig, resetUserPassword } from "../services/auth";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [authCfg, setAuthCfg] = useState(null);

  useEffect(() => {
    getAuthConfig().then(setAuthCfg).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const user = await login({ email, password });
      if (user.role === "ADMIN") navigate("/admin");
      else if (user.role === "RESPONDER") navigate("/responder");
      else navigate("/citizen");
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Login failed. Please check your email and password."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    setError("");
    setInfo("");
    if (!email.trim()) {
      setError("Enter your email address first to reset your password.");
      return;
    }
    try {
      const res = await resetUserPassword(email.trim());
      setInfo(
        res.sent
          ? "Password reset email sent via Firebase."
          : res.message
      );
    } catch (err) {
      setError(err?.message || "Password reset failed.");
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="rqv-card p-7 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-2xl bg-[#5278E8] text-white flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="font-display font-extrabold text-2xl text-[#172033]">
            Sign in to ResQVoice AI
          </h1>
          <p className="text-xs text-[#475569]">
            Access Citizen, Responder, or Command Centre portals
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#DC3545]/30 text-xs text-[#DC3545] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {info && (
          <div className="p-3 rounded-xl bg-[#EFF6FF] border border-[#60A5FA]/40 text-xs text-[#5278E8]">
            {info}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#172033] mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5EAF2] text-sm focus:outline-none focus:border-[#5278E8]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#172033] mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5EAF2] text-sm focus:outline-none focus:border-[#5278E8]"
            />
          </div>

          <button type="submit" disabled={loading} className="rqv-btn-primary w-full">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
            {loading ? "Authenticating..." : "Login"}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 text-[#5278E8] font-semibold hover:underline"
          >
            <KeyRound className="w-3.5 h-3.5" /> Forgot password?
          </button>
          <Link to="/register" className="text-[#5278E8] font-semibold hover:underline">
            Create an account →
          </Link>
        </div>

        {authCfg?.dev_local_auth_enabled && (
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2] text-[11px] text-[#475569] space-y-1">
            <div className="font-bold text-[#172033]">
              Development Demo Accounts (after running seed script):
            </div>
            <div>Citizen: <code>citizen.demo@resqvoice.org</code> / <code>DemoCitizen@2026</code></div>
            <div>Admin: <code>admin.demo@resqvoice.org</code> / <code>DemoAdmin@2026</code></div>
            <div>Responder: <code>responder.demo@resqvoice.org</code> / <code>DemoResponder@2026</code></div>
          </div>
        )}
      </div>
    </div>
  );
}
