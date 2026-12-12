import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  Phone,
  Radio,
  Search,
  ShieldAlert,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { fetchMyIncidents, trackIncidentByCode } from "../services/incidentService";
import { fetchResources } from "../services/mapService";
import { PriorityBadge, StatusBadge } from "../components/Cards/StatusBadge";

export default function CitizenDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState({ counts: { total: 0, pending: 0, active: 0, resolved: 0 }, items: [] });
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [trackCode, setTrackCode] = useState("");
  const [trackError, setTrackError] = useState("");

  useEffect(() => {
    Promise.all([
      fetchMyIncidents().then(setData).catch(() => {}),
      fetchResources().then((r) => setResources(r.slice(0, 4))).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const { counts, items } = data;
  const activeList = items.filter((i) =>
    ["VERIFIED", "ASSIGNED", "ACCEPTED", "RESPONDING", "ON_SCENE"].includes(i.status)
  );

  const handleTrack = async (e) => {
    e.preventDefault();
    setTrackError("");
    if (!trackCode.trim()) return;
    try {
      const res = await trackIncidentByCode(trackCode.trim());
      if (res?.id) navigate(`/citizen/incidents/${res.id}`);
    } catch (err) {
      setTrackError(err?.response?.data?.detail || "Incident code not found.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Prominent SOS */}
      <div className="rqv-card p-6 flex flex-wrap items-center justify-between gap-4 border-l-4 border-l-[#1E73BE]">
        <div>
          <h1 className="font-display font-extrabold text-2xl text-[#123B66]">
            Welcome, {user?.full_name}
          </h1>
          <p className="text-xs text-[#718096] mt-1">
            Report emergencies in English, Hindi, or Marathi, track live status updates, and locate verified resources.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/sos" className="rqv-btn-danger !px-6 !py-3 !text-sm shadow-sm">
            <Radio className="w-5 h-5 animate-pulse" /> REPORT SOS
          </Link>
          <Link to="/report" className="rqv-btn-primary !px-5 !py-3 !text-sm">
            <ShieldAlert className="w-4 h-4" /> Report Emergency
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "My Reports", value: counts.total, icon: FileText, color: "text-[#123B66]" },
          { label: "Pending Review", value: counts.pending, icon: Clock, color: "text-[#FF9F43]" },
          { label: "Active Incidents", value: counts.active, icon: Activity, color: "text-[#1E73BE]" },
          { label: "Resolved / Closed", value: counts.resolved, icon: CheckCircle2, color: "text-[#239B77]" },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rqv-card p-4">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-[#718096]">
                <span>{c.label}</span>
                <Icon className="w-4 h-4 text-[#1E73BE]" />
              </div>
              <div className={`text-3xl font-extrabold mt-2 ${c.color}`}>
                {loading ? "—" : c.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Track Emergency + Active Incidents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rqv-card p-5 space-y-3">
          <h2 className="font-bold text-base text-[#123B66] flex items-center gap-2">
            <Search className="w-4 h-4 text-[#1E73BE]" /> Track Emergency by Incident ID
          </h2>
          <form onSubmit={handleTrack} className="flex gap-2">
            <input
              type="text"
              value={trackCode}
              onChange={(e) => setTrackCode(e.target.value)}
              placeholder="Enter Incident ID (e.g. RQ-2026-00001)"
              className="flex-1 px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-xs focus:outline-none focus:border-[#1E73BE]"
            />
            <button type="submit" className="rqv-btn-primary !py-2 !px-4 !text-xs">
              Track
            </button>
          </form>
          {trackError && <p className="text-xs text-[#E63946] font-semibold">{trackError}</p>}

          <div className="pt-2 border-t border-[#E2E8F0]">
            <div className="text-xs font-bold text-[#123B66] mb-2">
              Active Incidents ({activeList.length})
            </div>
            {activeList.length === 0 ? (
              <p className="text-xs text-[#718096]">No active verified or dispatched incidents right now.</p>
            ) : (
              <div className="space-y-2">
                {activeList.slice(0, 3).map((inc) => (
                  <Link
                    key={inc.id}
                    to={`/citizen/incidents/${inc.id}`}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#EBF4FC] border border-[#1E73BE]/30 text-xs"
                  >
                    <span className="font-bold text-[#123B66]">
                      {inc.incident_code} • {inc.category}
                    </span>
                    <StatusBadge status={inc.status} />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Nearby Verified Resources */}
        <div className="rqv-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-[#123B66] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#239B77]" /> Nearby Verified Resources
            </h2>
            <Link to="/resources" className="text-xs font-semibold text-[#1E73BE] hover:underline">
              Explore All →
            </Link>
          </div>
          {resources.length === 0 ? (
            <p className="text-xs text-[#718096]">No resources loaded.</p>
          ) : (
            <div className="space-y-2">
              {resources.map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[#123B66] truncate">{r.name}</div>
                    <div className="text-[11px] text-[#718096] truncate">
                      {r.category} • {r.address}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1E73BE] shrink-0">
                    <Phone className="w-3 h-3" /> {r.contact_phone}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Emergency Safety Tips + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rqv-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-[#123B66] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#1E73BE]" /> Emergency Safety Tips
            </h2>
            <Link to="/awareness" className="text-xs font-semibold text-[#1E73BE] hover:underline">
              Guide →
            </Link>
          </div>
          <ul className="space-y-2 text-xs text-[#263445]">
            <li className="p-2.5 rounded-xl bg-[#FEF2F2] border border-[#E63946]/20">
              <strong className="text-[#E63946]">Immediate Threat:</strong> Always call <strong>112</strong> directly first.
            </li>
            <li className="p-2.5 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
              <strong>Fire / Smoke:</strong> Stay low under smoke, exit via stairs, never use elevators.
            </li>
            <li className="p-2.5 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
              <strong>Flooding:</strong> Move to higher ground and avoid walking or driving through moving water.
            </li>
          </ul>
        </div>

        <div className="lg:col-span-2 rqv-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-[#123B66]">Recent Activity</h2>
            <Link to="/citizen/incidents" className="text-xs font-semibold text-[#1E73BE] hover:underline">
              My Reports →
            </Link>
          </div>
          {loading ? (
            <p className="text-xs text-[#718096] py-4">Loading your reports...</p>
          ) : items.length === 0 ? (
            <div className="text-center py-8 text-xs text-[#718096]">
              You haven&apos;t submitted any emergency reports yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {items.slice(0, 5).map((inc) => (
                <Link
                  key={inc.id}
                  to={`/citizen/incidents/${inc.id}`}
                  className="block p-3.5 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] hover:border-[#1E73BE] transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[#123B66]">
                        {inc.incident_code} • {inc.category}
                      </div>
                      <div className="text-[11px] text-[#718096] mt-0.5 line-clamp-1">
                        {inc.description}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <PriorityBadge
                        priority={inc.approved_priority || inc.ai_recommended_priority || inc.reporter_severity}
                      />
                      <StatusBadge status={inc.status} />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
