import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  LocateFixed,
  Phone,
  Radio,
  ShieldAlert,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { triggerSOSDistress } from "../services/incidentService";

export default function SOS() {
  const { user } = useAuth();
  const [gps, setGps] = useState(null);
  const [gpsError, setGpsError] = useState("");
  const [addressText, setAddressText] = useState("");
  const [message, setMessage] = useState("");
  const [contactPhone, setContactPhone] = useState(user?.phone || "");
  const [language, setLanguage] = useState(user?.preferred_language || "en");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null);

  const requestGPS = () => {
    setGpsError("");
    if (!navigator.geolocation) {
      setGpsError("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
          accuracy_meters: Math.round(pos.coords.accuracy),
        });
      },
      (err) => {
        setGpsError(err.message || "Location permission denied.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleConfirmSOS = async () => {
    setError("");
    setSending(true);
    try {
      const res = await triggerSOSDistress({
        message: message.trim() || "Emergency SOS distress alert triggered by citizen.",
        latitude: gps?.latitude ?? null,
        longitude: gps?.longitude ?? null,
        accuracy_meters: gps?.accuracy_meters ?? null,
        address_text: addressText.trim() || null,
        contact_phone: contactPhone.trim() || null,
        language,
        confirmed: true,
      });
      setCreated(res);
      setConfirmOpen(false);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          "Could not send SOS distress report. Please dial 112 immediately if in danger."
      );
      setConfirmOpen(false);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      {/* Critical 112 Reminder */}
      <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#E92335]/30 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs text-[#172033]">
          <ShieldAlert className="w-5 h-5 text-[#E92335] shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-[#E92335]">
              NOT A DIRECT POLICE / AMBULANCE / FIRE DISPATCH
            </div>
            <p className="mt-0.5 leading-relaxed">
              ResQVoice AI SOS notifies authorized command-centre coordinators for
              human review. In immediate life-threatening emergencies, dial India&apos;s
              official emergency helpline <strong>112</strong> directly.
            </p>
          </div>
        </div>
        <a href="tel:112" className="rqv-btn-danger !py-2 !px-4 !text-xs shrink-0">
          <Phone className="w-3.5 h-3.5" /> Call 112 Directly
        </a>
      </div>

      {!user ? (
        <div className="rqv-card p-8 text-center space-y-4">
          <Radio className="w-12 h-12 text-[#E92335] mx-auto" />
          <h1 className="font-display font-extrabold text-2xl text-[#172033]">
            Sign In Required for Authenticated SOS
          </h1>
          <p className="text-xs text-[#475569] max-w-md mx-auto">
            To prevent spam and allow command coordinators to track and update your
            distress report, please sign in — or call <strong>112</strong> right away
            if you are in immediate peril.
          </p>
          <div className="flex justify-center gap-3">
            <Link to="/login" className="rqv-btn-primary">Sign In</Link>
            <a href="tel:112" className="rqv-btn-danger">Call 112</a>
          </div>
        </div>
      ) : created ? (
        <div className="rqv-card p-7 space-y-4 border-[#20A477]/40">
          <div className="flex items-center gap-2.5 text-[#20A477]">
            <CheckCircle2 className="w-6 h-6" />
            <h2 className="font-display font-extrabold text-xl text-[#172033]">
              SOS Distress Report Logged: {created.incident_code}
            </h2>
          </div>
          <p className="text-xs text-[#475569]">
            Authorized ResQVoice AI administrators have been notified. Remember:
            this does not automatically dispatch emergency services — please call 112
            if immediate rescue is needed.
          </p>
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2] text-xs space-y-1">
            <div><strong>Status:</strong> {created.status}</div>
            <div><strong>AI Analysis Status:</strong> {created.ai_analysis?.status || "pending"}</div>
            {created.ai_analysis?.raw_error && (
              <div className="text-amber-700">Note: {created.ai_analysis.raw_error}</div>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/citizen/incidents" className="rqv-btn-primary !text-xs">
              Track in Citizen Portal
            </Link>
            <a href="tel:112" className="rqv-btn-danger !text-xs">
              Call 112
            </a>
          </div>
        </div>
      ) : (
        <div className="rqv-card p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#172033]">
              SOS Distress Beacon
            </h1>
            <p className="text-xs text-[#475569]">
              Send a high-priority distress signal to the ResQVoice AI Command Centre
              (1 submission per 60 seconds rate limit).
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#DC3545]/30 text-xs text-[#DC3545] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Location Permission */}
          <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E5EAF2] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#172033]">
                1. Share GPS Coordinates (With Your Permission)
              </span>
              <button
                type="button"
                onClick={requestGPS}
                className="rqv-btn-outline !py-1.5 !px-3 !text-xs !text-[#5278E8]"
              >
                <LocateFixed className="w-3.5 h-3.5" /> Allow GPS Access
              </button>
            </div>
            {gps ? (
              <div className="text-xs text-[#20A477] font-semibold">
                GPS Captured: {gps.latitude}, {gps.longitude} (±{gps.accuracy_meters}m)
              </div>
            ) : (
              <div className="text-xs text-[#475569]">
                {gpsError || "Optional: Click 'Allow GPS Access' or enter a landmark below."}
              </div>
            )}
            <input
              type="text"
              value={addressText}
              onChange={(e) => setAddressText(e.target.value)}
              placeholder="Landmark / Street / Area (manual location)"
              className="w-full px-3.5 py-2 rounded-xl border border-[#E5EAF2] text-xs bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#172033] mb-1">
                Callback Phone Number
              </label>
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+91 ..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5EAF2] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172033] mb-1">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5EAF2] text-xs bg-white"
              >
                <option value="en">English</option>
                <option value="hi">Hindi (हिन्दी)</option>
                <option value="mr">Marathi (मराठी)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#172033] mb-1">
              Optional Distress Message
            </label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Briefly describe your situation (e.g., trapped on roof due to flash flood, 3 people)..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5EAF2] text-xs"
            />
          </div>

          {/* Prominent SOS Trigger */}
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="w-48 h-48 rounded-full bg-[#E92335] hover:bg-[#DC3545] text-white font-display font-extrabold text-xl shadow-soft border-8 border-[#FEF2F2] flex flex-col items-center justify-center gap-2 transition-transform active:scale-95"
            >
              <Radio className="w-10 h-10 animate-pulse" />
              <span>SEND SOS</span>
              <span className="text-[11px] font-medium opacity-90">Tap to Confirm</span>
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E5EAF2] max-w-md w-full p-6 space-y-4 shadow-soft">
            <div className="flex items-center gap-2 text-[#E92335]">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-bold text-base text-[#172033]">
                Confirm SOS Distress Transmission
              </h3>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              This will create an urgent SOS distress report in ResQVoice AI and alert
              human command-centre administrators. It does <strong>not</strong> dial
              112 or automatically dispatch emergency services.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rqv-btn-outline !py-2 !text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={handleConfirmSOS}
                className="rqv-btn-danger !py-2 !text-xs"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {sending ? "Sending SOS..." : "Confirm & Send SOS"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
