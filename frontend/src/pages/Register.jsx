import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Loader2, Shield, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    preferred_language: "en",
    role: "CITIZEN",
    badge_number: "",
    unit_name: "",
    specialization: "General Response",
    station_name: "",
    city: "Pune",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await register(form);
      if (user.role === "RESPONDER") navigate("/responder");
      else navigate("/citizen");
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Registration failed. Please check your details."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-10">
      <div className="rqv-card p-7 space-y-5">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-2xl bg-[#5278E8] text-white flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="font-display font-extrabold text-2xl text-[#172033]">
            Create ResQVoice AI Account
          </h1>
          <p className="text-xs text-[#475569]">
            Register as a Citizen or Field Responder (Admins are provisioned securely)
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#DC3545]/30 text-xs text-[#DC3545] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2]">
            {["CITIZEN", "RESPONDER"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => update("role", r)}
                className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                  form.role === r
                    ? "bg-[#5278E8] text-white"
                    : "text-[#475569] hover:text-[#172033]"
                }`}
              >
                {r === "CITIZEN" ? "Citizen Account" : "Field Responder"}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#172033] mb-1">Full Name *</label>
              <input
                type="text"
                required
                minLength={2}
                value={form.full_name}
                onChange={(e) => update("full_name", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5EAF2] text-sm focus:outline-none focus:border-[#5278E8]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172033] mb-1">Phone Number</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
                placeholder="+91 ..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5EAF2] text-sm focus:outline-none focus:border-[#5278E8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#172033] mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5EAF2] text-sm focus:outline-none focus:border-[#5278E8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#172033] mb-1">Password *</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => update("password", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5EAF2] text-sm focus:outline-none focus:border-[#5278E8]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172033] mb-1">
                Preferred Language
              </label>
              <select
                value={form.preferred_language}
                onChange={(e) => update("preferred_language", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5EAF2] text-sm bg-white focus:outline-none focus:border-[#5278E8]"
              >
                <option value="en">English</option>
                <option value="hi">Hindi (हिन्दी)</option>
                <option value="mr">Marathi (मराठी)</option>
              </select>
            </div>
          </div>

          {form.role === "RESPONDER" && (
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2] space-y-3">
              <div className="text-xs font-bold text-[#172033]">
                Responder Unit Details (Admin verification required before receiving dispatches)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Unit Name (e.g. Fire Squad 4)"
                  value={form.unit_name}
                  onChange={(e) => update("unit_name", e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#E5EAF2] text-xs bg-white"
                />
                <input
                  type="text"
                  placeholder="Badge / Callsign ID"
                  value={form.badge_number}
                  onChange={(e) => update("badge_number", e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#E5EAF2] text-xs bg-white"
                />
                <select
                  value={form.specialization}
                  onChange={(e) => update("specialization", e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#E5EAF2] text-xs bg-white"
                >
                  <option value="General Response">General Response</option>
                  <option value="Fire & Rescue">Fire & Rescue</option>
                  <option value="Medical / EMS">Medical / EMS</option>
                  <option value="Flood & Water Rescue">Flood & Water Rescue</option>
                  <option value="Police & Traffic">Police & Traffic</option>
                  <option value="NDRF / Disaster Relief">NDRF / Disaster Relief</option>
                </select>
                <input
                  type="text"
                  placeholder="Station / City"
                  value={form.station_name}
                  onChange={(e) => update("station_name", e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#E5EAF2] text-xs bg-white"
                />
              </div>
            </div>
          )}

          <button type="submit" disabled={loading} className="rqv-btn-primary w-full">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
            {loading ? "Creating Account..." : "Register Account"}
          </button>
        </form>

        <p className="text-center text-xs text-[#475569]">
          Already registered?{" "}
          <Link to="/login" className="text-[#5278E8] font-semibold hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
