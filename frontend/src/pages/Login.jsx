import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, KeyRound, Loader2, LogIn, Shield } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { completePasswordReset, getAuthConfig, requestPasswordReset } from "../services/auth";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [authCfg, setAuthCfg] = useState(null);

  // Password recovery panel
  const [showRecovery, setShowRecovery] = useState(false);
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  useEffect(() => {
    getAuthConfig().then(setAuthCfg).catch(() => {});
  }, []);

  const performLogin = async (loginEmail, loginPassword) => {
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const user = await login({ email: loginEmail, password: loginPassword });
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const handleRequestReset = async () => {
    setError("");
    setInfo("");
    if (!email.trim()) {
      setError("Enter your email address first to request password recovery.");
      return;
    }
    try {
      const res = await requestPasswordReset(email.trim());
      setInfo(res.message);
      if (res.dev_reset_token) {
        setResetToken(res.dev_reset_token);
        setShowRecovery(true);
      }
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || "Password reset failed.");
    }
  };

  const handleCompleteReset = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    if (newPassword !== confirmNewPassword) {
      setError("New password and confirmation do not match.");
      return;
    }
    try {
      const res = await completePasswordReset({
        reset_token: resetToken,
        new_password: newPassword,
        confirm_password: confirmNewPassword,
      });
      setInfo(res.message);
      setShowRecovery(false);
      setPassword("");
    } catch (err) {
      setError(err?.response?.data?.detail || "Could not update password.");
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="rqv-card p-7 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-2xl bg-[#1E73BE] text-white flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="font-display font-extrabold text-2xl text-[#123B66]">
            Sign in to ResQVoice AI
          </h1>
          <p className="text-xs text-[#718096]">
            Role-based access to Citizen, Responder, and Admin Command Centre
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#E63946]/30 text-xs text-[#E63946] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {info && (
          <div className="p-3 rounded-xl bg-[#EBF4FC] border border-[#1E73BE]/30 text-xs text-[#123B66] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#1E73BE] shrink-0 mt-0.5" />
            <span>{info}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#123B66] mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#1E73BE]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#123B66] mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#1E73BE]"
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
            onClick={handleRequestReset}
            className="inline-flex items-center gap-1 text-[#1E73BE] font-semibold hover:underline"
          >
            <KeyRound className="w-3.5 h-3.5" /> Forgot password?
          </button>
          <Link to="/register" className="text-[#1E73BE] font-semibold hover:underline">
            Create an account →
          </Link>
        </div>

        {showRecovery && (
          <form onSubmit={handleCompleteReset} className="p-4 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] space-y-3">
            <div className="text-xs font-bold text-[#123B66]">Complete Password Recovery (Dev Mode)</div>
            <input
              type="password"
              required
              minLength={6}
              placeholder="New password (min 6 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Confirm new password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white"
            />
            <button type="submit" className="rqv-btn-primary !py-2 !text-xs w-full">
              Update Password
            </button>
          </form>
        )}

        {authCfg?.dev_local_auth_enabled && (
          <div className="p-4 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] text-[11px] text-[#718096] space-y-2">
            <div className="font-bold text-[#123B66]">
              Isolated Demo Mode Accounts (Click to Sign In):
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {[
                { label: "Demo Citizen", e: "citizen.demo@resqvoice.org", p: "DemoCitizen@2026" },
                { label: "Demo Admin (Command Centre)", e: "admin.demo@resqvoice.org", p: "DemoAdmin@2026" },
                { label: "Demo Responder", e: "responder.demo@resqvoice.org", p: "DemoResponder@2026" },
              ].map((acc) => (
                <button
                  key={acc.e}
                  type="button"
                  onClick={() => performLogin(acc.e, acc.p)}
                  className="text-left px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] hover:border-[#1E73BE] transition-colors flex items-center justify-between"
                >
                  <span className="font-bold text-[#123B66]">{acc.label}</span>
                  <span className="text-[10px] text-[#1E73BE] font-semibold">{acc.e}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
