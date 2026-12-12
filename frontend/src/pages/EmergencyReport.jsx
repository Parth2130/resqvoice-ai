import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  LocateFixed,
  Mic,
  Phone,
  Search,
  Send,
  Square,
  Trash2,
  Upload,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { submitEmergencyIncident, trackIncidentByCode } from "../services/incidentService";
import { PriorityBadge, StatusBadge } from "../components/Cards/StatusBadge";

const HAZARD_CATEGORIES = [
  { name: "Flood / Flash Flooding", desc: "Water entering homes, submerged roads" },
  { name: "Fire / Wildfire", desc: "Active flames, building blaze, smoke" },
  { name: "Earthquake / Building Collapse", desc: "Building tremor, structural cracks, debris" },
  { name: "Landslide / Rockfall", desc: "Slope failure, blocked ghat highways" },
  { name: "Cyclone / High Gale", desc: "Extreme winds, fallen trees, damaged roofs" },
  { name: "Severe Road Accident", desc: "Multi-vehicle collision, transit blockage" },
  { name: "Mass Medical Emergency", desc: "Mass casualty, trauma, severe medical distress" },
  { name: "Other Disaster Distress", desc: "Chemical, gas leak, urban hazard" },
];

const SEVERITIES = [
  { name: "Critical", desc: "Life at immediate risk" },
  { name: "High", desc: "Rapidly escalating" },
  { name: "Medium", desc: "Significant hazard" },
  { name: "Low", desc: "Caution / Minor" },
];

export default function EmergencyReport() {
  const { user } = useAuth();
  const [tab, setTab] = useState("report");

  // Form state
  const [category, setCategory] = useState("Flood / Flash Flooding");
  const [severity, setSeverity] = useState("High");
  const [language, setLanguage] = useState(user?.preferred_language || "en");
  const [description, setDescription] = useState("");
  const [contactPhone, setContactPhone] = useState(user?.phone || "");

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [audioName, setAudioName] = useState("");
  const [speechPreview, setSpeechPreview] = useState("");
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  // Images state
  const [images, setImages] = useState([]);

  // GPS state
  const [gps, setGps] = useState({
    latitude: "",
    longitude: "",
    accuracy_meters: null,
    location_source: "unknown",
    address_text: "",
  });
  const [gpsStatus, setGpsStatus] = useState("");

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedIncident, setSubmittedIncident] = useState(null);

  // Track Incident Tab state
  const [trackCode, setTrackCode] = useState("");
  const [trackResult, setTrackResult] = useState(null);
  const [trackError, setTrackError] = useState("");
  const [tracking, setTracking] = useState(false);

  const startRecording = async () => {
    setSubmitError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        setAudioName("voice_report.webm");
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
    } catch (err) {
      setSubmitError("Microphone access denied or unavailable: " + (err.message || ""));
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const deleteAudio = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioBlob(null);
    setAudioUrl(null);
    setAudioName("");
  };

  const handleAudioFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioBlob(file);
    setAudioUrl(URL.createObjectURL(file));
    setAudioName(file.name);
  };

  const runBrowserDictationHelper = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechPreview("Browser SpeechRecognition API is not supported in this browser.");
      return;
    }
    const rec = new SpeechRec();
    rec.lang = language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN";
    rec.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setSpeechPreview(transcript);
      setDescription((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => setSpeechPreview("Browser speech recognition could not capture audio.");
    rec.start();
  };

  const handleImagesChange = (e) => {
    const selected = Array.from(e.target.files || []);
    const combined = [...images, ...selected].slice(0, 4).map((f) =>
      f.preview ? f : { file: f, preview: URL.createObjectURL(f) }
    );
    setImages(combined);
  };

  const removeImage = (idx) => {
    setImages((prev) => {
      const target = prev[idx];
      if (target?.preview) URL.revokeObjectURL(target.preview);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const requestGPS = () => {
    setGpsStatus("Requesting GPS permission...");
    if (!navigator.geolocation) {
      setGpsStatus("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
          accuracy_meters: Math.round(pos.coords.accuracy),
          location_source: "gps",
        }));
        setGpsStatus(`GPS acquired (±${Math.round(pos.coords.accuracy)}m accuracy)`);
      },
      (err) => {
        setGpsStatus(`GPS unavailable: ${err.message}. You can enter address/coordinates manually.`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    if (description.trim().length < 10 && !audioBlob) {
      setSubmitError("Please enter at least 10 characters in description or attach a voice recording.");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("category", category);
      fd.append("description", description.trim());
      fd.append("reporter_severity", severity);
      fd.append("language", language);
      fd.append("location_source", gps.location_source);
      if (gps.latitude !== "") fd.append("latitude", String(gps.latitude));
      if (gps.longitude !== "") fd.append("longitude", String(gps.longitude));
      if (gps.accuracy_meters != null) fd.append("accuracy_meters", String(gps.accuracy_meters));
      if (gps.address_text.trim()) fd.append("address_text", gps.address_text.trim());
      if (contactPhone.trim()) fd.append("contact_phone", contactPhone.trim());

      images.forEach((item) => {
        fd.append("images", item.file);
      });
      if (audioBlob) {
        fd.append("audio", audioBlob, audioName || "voice_report.webm");
      }

      const res = await submitEmergencyIncident(fd);
      setSubmittedIncident(res);
    } catch (err) {
      setSubmitError(
        err?.response?.data?.detail || "Failed to submit emergency report. Please try again or call 112."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackSearch = async (e) => {
    e.preventDefault();
    setTrackError("");
    setTrackResult(null);
    if (!trackCode.trim()) return;
    setTracking(true);
    try {
      const res = await trackIncidentByCode(trackCode.trim());
      setTrackResult(res);
    } catch (err) {
      setTrackError(err?.response?.data?.detail || "Incident code not found.");
    } finally {
      setTracking(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* Top 112 Notice (Screenshot 4) */}
      <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#E92335]/25 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs text-[#172033]">
          <AlertTriangle className="w-4 h-4 text-[#E92335] shrink-0 mt-0.5" />
          <span>
            If anyone is actively injured, trapped, or in immediate life danger, please
            immediately dial India&apos;s emergency helpline <strong>112</strong> directly.
          </span>
        </div>
        <a href="tel:112" className="rqv-btn-danger !py-2 !px-4 !text-xs shrink-0">
          <Phone className="w-3.5 h-3.5" /> Call 112 Directly
        </a>
      </div>

      {/* Tab Switcher (Screenshot 4) */}
      <div className="rqv-card p-1.5 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setTab("report")}
          className={`py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 ${
            tab === "report"
              ? "bg-[#5278E8] text-white shadow-sm"
              : "text-[#475569] hover:text-[#172033]"
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          1. Report Emergency Incident
        </button>
        <button
          type="button"
          onClick={() => setTab("track")}
          className={`py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 ${
            tab === "track"
              ? "bg-[#5278E8] text-white shadow-sm"
              : "text-[#475569] hover:text-[#172033]"
          }`}
        >
          <Search className="w-4 h-4" />
          2. Track Incident Status
        </button>
      </div>

      {tab === "track" ? (
        <div className="rqv-card p-6 space-y-5">
          <h2 className="font-display font-bold text-lg text-[#172033]">
            Track Reported Incident Status
          </h2>
          <form onSubmit={handleTrackSearch} className="flex gap-2">
            <input
              type="text"
              value={trackCode}
              onChange={(e) => setTrackCode(e.target.value)}
              placeholder="Enter Incident ID (e.g. RQV-2026-0001)"
              className="flex-1 px-4 py-2.5 rounded-xl border border-[#E5EAF2] text-sm"
            />
            <button type="submit" disabled={tracking} className="rqv-btn-primary">
              {tracking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Track
            </button>
          </form>

          {trackError && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] text-xs text-[#DC3545]">{trackError}</div>
          )}

          {trackResult && (
            <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#E5EAF2] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-extrabold text-[#172033]">
                    {trackResult.incident_code} — {trackResult.category}
                  </div>
                  <div className="text-xs text-[#475569]">
                    Reported {new Date(trackResult.created_at).toLocaleString()}
                    {trackResult.city ? ` • ${trackResult.city}` : ""}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={trackResult.approved_priority || trackResult.ai_recommended_priority || trackResult.reporter_severity} />
                  <StatusBadge status={trackResult.status} />
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                  Status Timeline
                </div>
                {trackResult.status_history?.map((h, i) => (
                  <div key={i} className="p-3 rounded-xl bg-white border border-[#E5EAF2] text-xs flex justify-between gap-2">
                    <div>
                      <span className="font-bold text-[#172033]">{h.new_status}</span>
                      {h.note && <span className="text-[#475569]"> — {h.note}</span>}
                    </div>
                    <span className="text-[11px] text-[#475569] shrink-0">
                      {new Date(h.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : !user ? (
        <div className="rqv-card p-8 text-center space-y-4">
          <h2 className="font-display font-extrabold text-xl text-[#172033]">
            Please Sign In to Submit an Incident Report
          </h2>
          <p className="text-xs text-[#475569] max-w-md mx-auto">
            Authenticated reporting protects responders from spoofed alerts and lets
            you track verification and responder progress in real time.
          </p>
          <div className="flex justify-center gap-3">
            <Link to="/login" className="rqv-btn-primary">Login</Link>
            <Link to="/register" className="rqv-btn-outline">Register</Link>
          </div>
        </div>
      ) : submittedIncident ? (
        <div className="rqv-card p-7 space-y-5 border-[#20A477]/40">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-7 h-7 text-[#20A477]" />
            <div>
              <h2 className="font-display font-extrabold text-xl text-[#172033]">
                Report Submitted: {submittedIncident.incident_code}
              </h2>
              <p className="text-xs text-[#475569]">
                Your report has been saved to the database and queued for Command Centre verification.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2]">
              <div className="text-[#475569]">User-Reported Severity</div>
              <div className="mt-1"><PriorityBadge priority={submittedIncident.reporter_severity} /></div>
            </div>
            <div className="p-3 rounded-xl bg-[#EFF6FF] border border-[#60A5FA]/40">
              <div className="text-[#5278E8] font-semibold">AI Recommended Priority</div>
              <div className="mt-1 font-bold text-[#172033]">
                {submittedIncident.ai_recommended_priority || "Unavailable (Pending Human Review)"}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2]">
              <div className="text-[#475569]">Admin-Approved Priority</div>
              <div className="mt-1 font-bold text-[#172033]">
                {submittedIncident.approved_priority || "Awaiting Admin Review"}
              </div>
            </div>
          </div>

          {submittedIncident.ai_analysis && (
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2] text-xs space-y-2">
              <div className="font-bold text-[#172033]">
                Gemini AI Analysis Status:{" "}
                <span className="uppercase text-[#5278E8]">
                  {submittedIncident.ai_analysis.status}
                </span>
              </div>
              {submittedIncident.ai_analysis.summary && (
                <p className="text-[#475569]">{submittedIncident.ai_analysis.summary}</p>
              )}
              {submittedIncident.ai_analysis.raw_error && (
                <p className="text-amber-700">
                  AI Note: {submittedIncident.ai_analysis.raw_error}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <Link to="/citizen/incidents" className="rqv-btn-primary !text-xs">
              View in My Incidents
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmittedIncident(null);
                setDescription("");
                deleteAudio();
                setImages([]);
              }}
              className="rqv-btn-outline !text-xs"
            >
              Submit Another Report
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rqv-card p-6 sm:p-7 space-y-7">
          {submitError && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#DC3545]/30 text-xs text-[#DC3545]">
              {submitError}
            </div>
          )}

          {/* A. Incident Category (Screenshot 4) */}
          <div className="space-y-3">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-[#172033]">
              Emergency Hazard Category *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {HAZARD_CATEGORIES.map((c) => {
                const selected = category === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setCategory(c.name)}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      selected
                        ? "bg-[#EEF2FF] border-[#5278E8] shadow-sm"
                        : "bg-white border-[#E5EAF2] hover:border-[#5278E8]/50"
                    }`}
                  >
                    <div
                      className={`text-xs font-bold ${
                        selected ? "text-[#5278E8]" : "text-[#172033]"
                      }`}
                    >
                      {c.name}
                    </div>
                    <div className="text-[11px] text-[#475569] mt-1 leading-snug">
                      {c.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* B. Initial Severity */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-extrabold uppercase tracking-wider text-[#172033]">
                Initial Severity Assessment (User-Reported) *
              </label>
              <span className="text-[11px] text-[#475569]">
                Distinct from AI-recommended & Admin-approved priority
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {SEVERITIES.map((s) => {
                const selected = severity === s.name;
                return (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => setSeverity(s.name)}
                    className={`p-3 rounded-xl border text-center transition-all ${
                      selected
                        ? "bg-[#EEF2FF] border-[#5278E8]"
                        : "bg-white border-[#E5EAF2] hover:border-[#5278E8]/50"
                    }`}
                  >
                    <div className={`text-xs font-bold ${selected ? "text-[#5278E8]" : "text-[#172033]"}`}>
                      {s.name}
                    </div>
                    <div className="text-[11px] text-[#475569] mt-0.5">{s.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* C. Description */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-extrabold uppercase tracking-wider text-[#172033]">
                Description of Emergency *
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                aria-label="Report Language"
                className="text-xs px-3 py-1 rounded-lg border border-[#E5EAF2] bg-white font-semibold"
              >
                <option value="en">Language: English</option>
                <option value="hi">Language: Hindi (हिन्दी)</option>
                <option value="mr">Language: Marathi (मराठी)</option>
              </select>
            </div>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what happened, visible hazards, approximate number of people affected and any other important information."
              className="w-full px-4 py-3 rounded-xl border border-[#E5EAF2] bg-[#F8FAFC] focus:bg-white text-sm focus:outline-none focus:border-[#5278E8]"
            />
          </div>

          {/* D. Voice Reporting */}
          <div className="p-4 rounded-2xl bg-[#EFF6FF]/60 border border-[#60A5FA]/30 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#172033]">
                  Multilingual Voice Reporting (Gemini Audio Pipeline)
                </div>
                <p className="text-[11px] text-[#475569]">
                  Record or upload audio in English, Hindi, or Marathi for backend Gemini processing.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!recording ? (
                  <button type="button" onClick={startRecording} className="rqv-btn-primary !py-2 !px-3.5 !text-xs">
                    <Mic className="w-3.5 h-3.5" /> Start Recording
                  </button>
                ) : (
                  <button type="button" onClick={stopRecording} className="rqv-btn-danger !py-2 !px-3.5 !text-xs">
                    <Square className="w-3.5 h-3.5" /> Stop Recording
                  </button>
                )}
                <label className="rqv-btn-outline !py-2 !px-3 !text-xs cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Upload Audio
                  <input type="file" accept="audio/*" onChange={handleAudioFileUpload} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={runBrowserDictationHelper}
                  className="rqv-btn-outline !py-2 !px-3 !text-[11px]"
                >
                  Browser Dictation Fallback
                </button>
              </div>
            </div>

            {audioUrl && (
              <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-white border border-[#E5EAF2]">
                <audio controls src={audioUrl} className="h-9 flex-1 min-w-[200px]" />
                <span className="text-xs text-[#475569]">{audioName}</span>
                <button type="button" onClick={deleteAudio} className="text-xs text-[#E92335] font-semibold inline-flex items-center gap-1">
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            )}
            {speechPreview && (
              <div className="text-[11px] text-[#475569] bg-white p-2.5 rounded-lg border border-[#E5EAF2]">
                <strong>Browser Speech Recognition (Client-Side Fallback):</strong> {speechPreview}
              </div>
            )}
          </div>

          {/* E. Image Upload */}
          <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E5EAF2] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#172033]">
                  Photo Evidence Upload (Max 4 Images)
                </div>
                <p className="text-[11px] text-[#475569]">
                  Note: Images assist human & AI review but do not alone confirm an emergency or establish location.
                </p>
              </div>
              <label className="rqv-btn-outline !py-2 !px-3.5 !text-xs cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" /> Upload Images
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleImagesChange}
                  className="hidden"
                />
              </label>
            </div>
            {images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {images.map((item, idx) => (
                  <div key={idx} className="relative rounded-xl overflow-hidden border border-[#E5EAF2] bg-white">
                    <img src={item.preview} alt={`Evidence ${idx + 1}`} className="w-full h-24 object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute top-1 right-1 p-1 rounded-full bg-white/90 text-[#E92335] shadow"
                      aria-label="Remove image"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* F. GPS Location & Contact */}
          <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E5EAF2] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#172033]">
                Location Information & Coordinates *
              </div>
              <button
                type="button"
                onClick={requestGPS}
                className="rqv-btn-outline !py-1.5 !px-3 !text-xs !text-[#5278E8]"
              >
                <LocateFixed className="w-3.5 h-3.5" /> Allow GPS Access
              </button>
            </div>
            {gpsStatus && <div className="text-xs text-[#5278E8] font-medium">{gpsStatus}</div>}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="number"
                step="any"
                placeholder="Latitude (e.g. 18.5204)"
                value={gps.latitude}
                onChange={(e) =>
                  setGps((g) => ({ ...g, latitude: e.target.value, location_source: "manual" }))
                }
                className="px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white text-xs"
              />
              <input
                type="number"
                step="any"
                placeholder="Longitude (e.g. 73.8567)"
                value={gps.longitude}
                onChange={(e) =>
                  setGps((g) => ({ ...g, longitude: e.target.value, location_source: "manual" }))
                }
                className="px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white text-xs"
              />
              <input
                type="tel"
                placeholder="Contact Phone (for follow-up)"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white text-xs"
              />
            </div>

            <input
              type="text"
              placeholder="Street address, landmark, ward or village name"
              value={gps.address_text}
              onChange={(e) => setGps((g) => ({ ...g, address_text: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white text-xs"
            />
          </div>

          <button type="submit" disabled={submitting} className="rqv-btn-primary w-full py-3.5">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {submitting ? "Uploading & Running Gemini Analysis..." : "Submit Emergency Report"}
          </button>
        </form>
      )}
    </div>
  );
}
