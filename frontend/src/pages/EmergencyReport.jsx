import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  LocateFixed,
  MapPin,
  Mic,
  Phone,
  Search,
  Send,
  Square,
  Trash2,
  Upload,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { submitEmergencyIncident, trackIncidentByCode } from "../services/incidentService";
import { PriorityBadge, StatusBadge } from "../components/Cards/StatusBadge";
import DisasterLeafletMap from "../components/Maps/DisasterLeafletMap";

const HAZARD_CATEGORIES = [
  "Fire",
  "Flood",
  "Road Accident",
  "Medical Emergency",
  "Building Collapse",
  "Natural Disaster",
  "Missing Person",
  "Other Emergency",
];

const SEVERITIES = [
  { name: "Critical", desc: "Life at immediate risk" },
  { name: "High", desc: "Rapidly escalating" },
  { name: "Medium", desc: "Significant hazard" },
  { name: "Low", desc: "Caution / Minor" },
];

export default function EmergencyReport() {
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const tr = t.report;

  const [tab, setTab] = useState("report");
  const [methodTab, setMethodTab] = useState("voice"); // voice | text | image

  // Form state
  const [category, setCategory] = useState("Flood");
  const [severity, setSeverity] = useState("High");
  const [description, setDescription] = useState("");
  const [peopleAffected, setPeopleAffected] = useState("");
  const [contactPhone, setContactPhone] = useState(user?.phone || "");

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [audioName, setAudioName] = useState("");
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  // Images state
  const [images, setImages] = useState([]);
  const [mediaError, setMediaError] = useState("");

  // GPS & Manual Location state
  const [gps, setGps] = useState({
    latitude: "",
    longitude: "",
    accuracy_meters: null,
    location_timestamp: "",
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
        stream.getTracks().forEach((track) => track.stop());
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
    if (file.size > 15 * 1024 * 1024) {
      setMediaError("Audio file exceeds 15 MB limit.");
      return;
    }
    setMediaError("");
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioBlob(file);
    setAudioUrl(URL.createObjectURL(file));
    setAudioName(file.name);
  };

  const handleImagesChange = (e) => {
    setMediaError("");
    const selected = Array.from(e.target.files || []);
    const validTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    const valid = [];
    for (const f of selected) {
      if (!validTypes.has(f.type)) {
        setMediaError(`Unsupported image type (${f.name}). Use JPG, PNG, or WEBP.`);
        continue;
      }
      if (f.size > 5 * 1024 * 1024) {
        setMediaError(`Image ${f.name} exceeds 5 MB limit.`);
        continue;
      }
      valid.push({ file: f, preview: URL.createObjectURL(f) });
    }
    setImages((prev) => [...prev, ...valid].slice(0, 4));
  };

  const removeImage = (idx) => {
    setImages((prev) => {
      const target = prev[idx];
      if (target?.preview) URL.revokeObjectURL(target.preview);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const requestGPS = () => {
    setGpsStatus("Requesting browser geolocation permission...");
    if (!navigator.geolocation) {
      setGpsStatus("Geolocation is not supported by your browser. Please select location manually below.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const ts = new Date(pos.timestamp || Date.now()).toISOString();
        setGps((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
          accuracy_meters: Math.round(pos.coords.accuracy),
          location_timestamp: ts,
          location_source: "gps",
        }));
        setGpsStatus(`GPS acquired (±${Math.round(pos.coords.accuracy)}m accuracy)`);
      },
      (err) => {
        setGpsStatus(`GPS declined/unavailable (${err.message}). Click on the map or enter address manually.`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleManualMapPick = ({ lat, lng }) => {
    setGps((prev) => ({
      ...prev,
      latitude: String(lat),
      longitude: String(lng),
      accuracy_meters: null,
      location_timestamp: new Date().toISOString(),
      location_source: "manual",
    }));
    setGpsStatus(`Manual map pin selected (${lat}, ${lng})`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    if (!user) {
      setSubmitError("Please sign in before submitting an emergency report.");
      return;
    }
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
      if (gps.location_timestamp) fd.append("location_timestamp", gps.location_timestamp);
      if (gps.address_text.trim()) fd.append("address_text", gps.address_text.trim());
      if (contactPhone.trim()) fd.append("contact_phone", contactPhone.trim());
      if (peopleAffected !== "") fd.append("people_affected_reported", String(peopleAffected));

      images.forEach((item) => fd.append("images", item.file));
      if (audioBlob) fd.append("audio", audioBlob, audioName || "voice_report.webm");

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

  const pickedCoords =
    gps.latitude !== "" && gps.longitude !== ""
      ? { lat: Number(gps.latitude), lng: Number(gps.longitude) }
      : null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* Top 112 Notice */}
      <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#E63946]/25 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs text-[#263445]">
          <AlertTriangle className="w-4 h-4 text-[#E63946] shrink-0 mt-0.5" />
          <span>{tr.notice112}</span>
        </div>
        <a href="tel:112" className="rqv-btn-danger !py-1.5 !px-3.5 !text-xs shrink-0">
          <Phone className="w-3.5 h-3.5" /> Call 112
        </a>
      </div>

      {/* Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#123B66]">
            {tr.pageTitle}
          </h1>
          <p className="text-xs text-[#718096] mt-0.5">{tr.pageSubtitle}</p>
        </div>
        <div className="inline-flex p-1 rounded-xl bg-white border border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => setTab("report")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              tab === "report" ? "bg-[#1E73BE] text-white" : "text-[#718096]"
            }`}
          >
            Submit Report
          </button>
          <button
            type="button"
            onClick={() => setTab("track")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              tab === "track" ? "bg-[#1E73BE] text-white" : "text-[#718096]"
            }`}
          >
            Track by Incident ID
          </button>
        </div>
      </div>

      {tab === "track" ? (
        <div className="rqv-card p-6 space-y-5">
          <form onSubmit={handleTrackSearch} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={trackCode}
              onChange={(e) => setTrackCode(e.target.value)}
              placeholder="Enter Incident ID (e.g. RQ-2026-00001)"
              className="flex-1 px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#1E73BE]"
            />
            <button type="submit" disabled={tracking} className="rqv-btn-primary">
              <Search className="w-4 h-4" /> {tracking ? "Searching..." : "Track Status"}
            </button>
          </form>

          {trackError && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] text-xs text-[#E63946] font-semibold">
              {trackError}
            </div>
          )}

          {trackResult && (
            <div className="space-y-4 pt-2 border-t border-[#E2E8F0]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-[#1E73BE]">{trackResult.incident_code}</span>
                  <h3 className="font-bold text-lg text-[#123B66]">{trackResult.category}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={trackResult.approved_priority || trackResult.ai_recommended_priority || trackResult.reporter_severity} />
                  <StatusBadge status={trackResult.status} />
                </div>
              </div>
              <div className="space-y-2">
                {trackResult.status_history?.map((h, i) => (
                  <div key={i} className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] flex flex-wrap justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold text-[#123B66]">{h.new_status.replaceAll("_", " ")}</span>
                      {h.note && <span className="text-[#718096]"> — {h.note}</span>}
                    </div>
                    <span className="text-[11px] text-[#718096]">
                      {new Date(h.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : submittedIncident ? (
        /* STEP 5: SUCCESS SCREEN */
        <div className="rqv-card p-7 space-y-5 border-t-4 border-t-[#239B77]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#ECFDF5] text-[#239B77] flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display font-extrabold text-xl text-[#123B66]">
                {tr.successTitle}: {submittedIncident.incident_code}
              </h2>
              <p className="text-xs text-[#718096]">{tr.successNote}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
              <div className="text-[#718096]">Incident ID</div>
              <div className="font-extrabold text-[#1E73BE] mt-0.5">{submittedIncident.incident_code}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
              <div className="text-[#718096]">Submission Time</div>
              <div className="font-bold text-[#123B66] mt-0.5">
                {new Date(submittedIncident.created_at).toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
              <div className="text-[#718096]">Initial Status</div>
              <div className="mt-1"><StatusBadge status={submittedIncident.status} /></div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] text-xs space-y-1.5">
            <div className="font-bold text-[#123B66]">Report Summary</div>
            <p className="text-[#263445]">{submittedIncident.description}</p>
            {submittedIncident.ai_analysis && (
              <div className="pt-2 border-t border-[#E2E8F0] text-[#1E73BE]">
                <strong>AI Status ({submittedIncident.ai_analysis.status}):</strong>{" "}
                {submittedIncident.ai_analysis.summary || submittedIncident.ai_analysis.raw_error}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <Link to={`/citizen/incidents/${submittedIncident.id}`} className="rqv-btn-primary">
              {tr.trackBtn} →
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmittedIncident(null);
                setDescription("");
                deleteAudio();
                setImages([]);
              }}
              className="rqv-btn-outline"
            >
              Submit Another Report
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {!user && (
            <div className="p-4 rounded-2xl bg-[#FFF7ED] border border-[#FF9F43]/40 text-xs text-[#263445] flex flex-wrap items-center justify-between gap-3">
              <span>Sign in to submit and track emergency reports securely.</span>
              <Link to="/login" className="rqv-btn-primary !py-1.5 !px-3.5 !text-xs">
                Login / Demo Sign In
              </Link>
            </div>
          )}

          {submitError && (
            <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#E63946]/30 text-xs text-[#E63946] font-semibold">
              {submitError}
            </div>
          )}

          {/* STEP 2: LANGUAGE SELECTION (Placed upfront or clearly labeled Step 2) */}
          <div className="rqv-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-base text-[#123B66]">{tr.step2Title}</h2>
                <p className="text-xs text-[#718096]">{tr.step2Desc}</p>
              </div>
              <div className="flex gap-2">
                {[
                  { code: "en", label: "English" },
                  { code: "hi", label: "हिन्दी (Hindi)" },
                  { code: "mr", label: "मराठी (Marathi)" },
                ].map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => setLanguage(l.code)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                      language === l.code
                        ? "bg-[#1E73BE] text-white border-[#1E73BE]"
                        : "bg-white text-[#263445] border-[#E2E8F0] hover:border-[#1E73BE]"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* STEP 1: REPORTING METHOD */}
          <div className="rqv-card p-6 space-y-4">
            <div>
              <h2 className="font-bold text-base text-[#123B66]">{tr.step1Title}</h2>
              <p className="text-xs text-[#718096]">{tr.step1Desc}</p>
            </div>

            <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
              {[
                { id: "voice", label: tr.voiceTab },
                { id: "text", label: tr.textTab },
                { id: "image", label: tr.imageTab },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethodTab(m.id)}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                    methodTab === m.id
                      ? "bg-[#1E73BE] text-white"
                      : "text-[#718096] hover:text-[#123B66]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* A. Voice Reporting */}
            {methodTab === "voice" && (
              <div className="p-4 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  {!recording ? (
                    <button type="button" onClick={startRecording} className="rqv-btn-primary !py-2 !px-4 !text-xs">
                      <Mic className="w-4 h-4" /> {audioUrl ? tr.recordAgain : tr.startRec}
                    </button>
                  ) : (
                    <button type="button" onClick={stopRecording} className="rqv-btn-danger !py-2 !px-4 !text-xs">
                      <Square className="w-4 h-4" /> {tr.stopRec}
                    </button>
                  )}
                  <label className="rqv-btn-outline !py-2 !px-3.5 !text-xs cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Upload Audio File
                    <input type="file" accept="audio/*" onChange={handleAudioFileUpload} className="hidden" />
                  </label>
                </div>
                {audioUrl && (
                  <div className="p-3 rounded-xl bg-white border border-[#E2E8F0] flex flex-wrap items-center gap-3">
                    <div className="text-xs font-semibold text-[#239B77]">{tr.playbackReady} ({audioName})</div>
                    <audio controls src={audioUrl} className="h-9 flex-1 min-w-[200px]" />
                    <button type="button" onClick={deleteAudio} className="text-xs text-[#E63946] font-bold flex items-center gap-1">
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* B. Text Reporting */}
            {methodTab === "text" && (
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <label className="font-bold text-[#123B66]">{tr.descLabel}</label>
                  <span className="text-[#718096]">{description.length} / 2000 chars</span>
                </div>
                <textarea
                  rows={4}
                  maxLength={2000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what happened, injuries, trapped individuals, or hazards..."
                  className="w-full px-4 py-3 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#1E73BE]"
                />
              </div>
            )}

            {/* C. Image Reporting */}
            {methodTab === "image" && (
              <div className="p-4 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] space-y-3">
                <label className="rqv-btn-outline !py-2 !px-4 !text-xs cursor-pointer">
                  <ImagePlus className="w-4 h-4 text-[#1E73BE]" /> Upload Incident Image (JPG/PNG/WEBP, max 5MB)
                  <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleImagesChange} className="hidden" />
                </label>
                {mediaError && <div className="text-xs text-[#E63946] font-semibold">{mediaError}</div>}
                {images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {images.map((item, idx) => (
                      <div key={idx} className="relative rounded-xl overflow-hidden border border-[#E2E8F0] bg-white">
                        <img src={item.preview} alt="Uploaded hazard preview" className="w-full h-24 object-cover" />
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          aria-label="Remove image"
                          className="absolute top-1.5 right-1.5 p-1 rounded-full bg-white/90 text-[#E63946] shadow"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Always visible summary of attached media */}
            <div className="flex flex-wrap gap-2 text-[11px] text-[#718096]">
              <span className="px-2.5 py-1 rounded-full bg-[#F4F8FC] border border-[#E2E8F0]">
                Voice: {audioBlob ? `Attached (${audioName})` : "None"}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#F4F8FC] border border-[#E2E8F0]">
                Text: {description.trim().length} chars
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#F4F8FC] border border-[#E2E8F0]">
                Images: {images.length} / 4
              </span>
            </div>
          </div>

          {/* STEP 3: LOCATION */}
          <div className="rqv-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-base text-[#123B66]">{tr.step3Title}</h2>
                <p className="text-xs text-[#718096]">{tr.step3Desc}</p>
              </div>
              <button type="button" onClick={requestGPS} className="rqv-btn-primary !py-2 !px-4 !text-xs">
                <LocateFixed className="w-4 h-4" /> {tr.captureGps}
              </button>
            </div>

            {gpsStatus && (
              <div className="p-2.5 rounded-xl bg-[#EBF4FC] border border-[#1E73BE]/30 text-xs text-[#123B66] font-semibold">
                {gpsStatus}
              </div>
            )}

            <p className="text-[11px] text-[#718096] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#1E73BE]" /> {tr.manualPickHint}
            </p>

            <DisasterLeafletMap
              selectable
              onMapClick={handleManualMapPick}
              pickedLocation={pickedCoords}
              heightClass="h-[240px]"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Latitude (optional)"
                value={gps.latitude}
                onChange={(e) => setGps({ ...gps, latitude: e.target.value, location_source: "manual" })}
                className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-xs"
              />
              <input
                type="text"
                placeholder="Longitude (optional)"
                value={gps.longitude}
                onChange={(e) => setGps({ ...gps, longitude: e.target.value, location_source: "manual" })}
                className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-xs"
              />
              <input
                type="text"
                placeholder="Street / Landmark / City"
                value={gps.address_text}
                onChange={(e) => setGps({ ...gps, address_text: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-xs"
              />
            </div>
          </div>

          {/* STEP 4: ADDITIONAL INFORMATION */}
          <div className="rqv-card p-6 space-y-4">
            <div>
              <h2 className="font-bold text-base text-[#123B66]">{tr.step4Title}</h2>
              <p className="text-xs text-[#718096]">{tr.step4Desc}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#123B66] mb-1.5">{tr.categoryLabel}</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm bg-white"
                >
                  {HAZARD_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#123B66] mb-1.5">{tr.severityLabel}</label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm bg-white"
                >
                  {SEVERITIES.map((s) => (
                    <option key={s.name} value={s.name}>{s.name} — {s.desc}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#123B66] mb-1.5">{tr.affectedLabel}</label>
                <input
                  type="number"
                  min={0}
                  max={10000}
                  value={peopleAffected}
                  onChange={(e) => setPeopleAffected(e.target.value)}
                  placeholder="e.g. 4"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#123B66] mb-1.5">{tr.phoneLabel}</label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
                />
              </div>
            </div>

            {methodTab !== "text" && (
              <div>
                <label className="block text-xs font-bold text-[#123B66] mb-1.5">
                  Additional Written Notes (Optional if Voice attached)
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add any extra landmarks or urgency notes..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
                />
              </div>
            )}
          </div>

          {/* STEP 5: SUBMIT */}
          <div className="rqv-card p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-bold text-sm text-[#123B66]">{tr.step5Title}</div>
              <div className="text-xs text-[#718096]">
                Your report is saved even if Gemini AI is unavailable.
              </div>
            </div>
            <button type="submit" disabled={submitting} className="rqv-btn-danger !px-7 !py-3">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {submitting ? tr.submittingBtn : tr.submitBtn}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
