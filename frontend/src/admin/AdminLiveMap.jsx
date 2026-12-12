import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Filter, MapPin, RefreshCw } from "lucide-react";
import { fetchAdminIncidents } from "../services/incidentService";
import { fetchResources } from "../services/mapService";
import DisasterLeafletMap from "../components/Maps/DisasterLeafletMap";
import { PriorityBadge, StatusBadge } from "../components/Cards/StatusBadge";

const CATEGORIES = [
  "",
  "Fire",
  "Flood",
  "Road Accident",
  "Medical Emergency",
  "Building Collapse",
  "Natural Disaster",
  "Missing Person",
  "Other Emergency",
];

const STATUSES = [
  "",
  "PENDING_VERIFICATION",
  "NEEDS_CLARIFICATION",
  "VERIFIED",
  "ASSIGNED",
  "ACCEPTED",
  "RESPONDING",
  "ON_SCENE",
  "RESOLVED",
  "CLOSED",
];

export default function AdminLiveMap() {
  const [incidents, setIncidents] = useState([]);
  const [resources, setResources] = useState([]);
  const [selected, setSelected] = useState(null);
  const [filters, setFilters] = useState({
    category: "",
    priority: "",
    status: "",
    date_from: "",
  });

  const load = useCallback(async () => {
    const params = { page_size: 100 };
    if (filters.category) params.category = filters.category;
    if (filters.priority) params.priority = filters.priority;
    if (filters.status) params.status = filters.status;
    if (filters.date_from) params.date_from = filters.date_from;

    const [incRes, resList] = await Promise.all([
      fetchAdminIncidents(params),
      fetchResources({}),
    ]);
    setIncidents(incRes.items || []);
    setResources(resList || []);
  }, [filters]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl text-[#123B66]">
            Live Incident & Resource Map
          </h1>
          <p className="text-xs text-[#718096]">
            Click any incident marker to inspect details. Color legend: Red (Critical), Orange (High), Yellow (Medium), Green (Low).
          </p>
        </div>
        <button type="button" onClick={load} className="rqv-btn-outline !py-2 !px-3.5 !text-xs">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Map
        </button>
      </div>

      {/* Filters */}
      <div className="rqv-card p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white"
        >
          {CATEGORIES.map((c) => (
            <option key={c || "all"} value={c}>
              {c || "All Incident Types"}
            </option>
          ))}
        </select>
        <select
          value={filters.priority}
          onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
          className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white"
        >
          <option value="">All Priorities</option>
          <option value="Critical">Critical (Red)</option>
          <option value="High">High (Orange)</option>
          <option value="Medium">Medium (Yellow)</option>
          <option value="Low">Low (Green)</option>
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white"
        >
          {STATUSES.map((s) => (
            <option key={s || "all"} value={s}>
              {s ? s.replaceAll("_", " ") : "All Statuses"}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={filters.date_from}
          onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
          className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <DisasterLeafletMap
            incidents={incidents}
            resources={resources}
            onIncidentClick={(inc) => setSelected(inc)}
            heightClass="h-[480px]"
          />
        </div>

        <div className="rqv-card p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-[#1E73BE]">
            <Filter className="w-4 h-4" /> Selected Incident Details
          </div>
          {!selected ? (
            <div className="text-xs text-[#718096] py-8 text-center">
              Click any marker on the map to preview incident details and open full verification controls.
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="font-extrabold text-[#1E73BE]">{selected.incident_code}</div>
              <div className="font-bold text-base text-[#123B66]">{selected.category}</div>
              <div className="flex flex-wrap gap-2">
                <PriorityBadge priority={selected.approved_priority || selected.ai_recommended_priority || selected.reporter_severity} />
                <StatusBadge status={selected.status} />
              </div>
              <p className="text-[#263445] leading-relaxed bg-[#F4F8FC] p-3 rounded-xl border border-[#E2E8F0]">
                {selected.description}
              </p>
              <div className="text-[#718096] flex items-start gap-1.5">
                <MapPin className="w-4 h-4 text-[#1E73BE] shrink-0" />
                <span>{selected.location?.address_text || "Coordinates recorded"}</span>
              </div>
              <Link to={`/admin/incidents/${selected.id}`} className="rqv-btn-primary w-full !py-2 !text-xs">
                Open Full Incident Review →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
