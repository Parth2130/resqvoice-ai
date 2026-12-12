import { useCallback, useEffect, useState } from "react";
import { Filter, LocateFixed, RefreshCw, RotateCcw } from "lucide-react";
import DisasterLeafletMap from "../components/Maps/DisasterLeafletMap";
import { WS_BASE_URL } from "../services/api";
import { fetchPublicMapIncidents, fetchResources } from "../services/mapService";

const CATEGORIES = [
  "All",
  "Flood / Flash Flooding",
  "Fire / Wildfire",
  "Earthquake / Building Collapse",
  "Landslide / Rockfall",
  "Cyclone / High Gale",
  "Severe Road Accident",
  "Mass Medical Emergency",
  "Other Disaster Distress",
];

const PRIORITIES = ["All", "Critical", "High", "Medium", "Low"];

export default function DisasterMap() {
  const [incidents, setIncidents] = useState([]);
  const [resources, setResources] = useState([]);
  const [category, setCategory] = useState("All");
  const [priority, setPriority] = useState("All");
  const [includeResolved, setIncludeResolved] = useState(false);
  const [showResources, setShowResources] = useState(true);
  const [userLoc, setUserLoc] = useState(null);
  const [resetTrigger, setResetTrigger] = useState(0);
  const [wsLive, setWsLive] = useState(false);

  const loadMapData = useCallback(async () => {
    const params = { include_resolved: includeResolved };
    if (category !== "All") params.category = category;
    if (priority !== "All") params.priority = priority;
    const [incData, resData] = await Promise.all([
      fetchPublicMapIncidents(params),
      showResources ? fetchResources({}) : Promise.resolve([]),
    ]);
    setIncidents(incData);
    setResources(resData);
  }, [category, priority, includeResolved, showResources]);

  useEffect(() => {
    loadMapData().catch(() => {});
  }, [loadMapData]);

  useEffect(() => {
    let cancelled = false;
    const ws = new WebSocket(`${WS_BASE_URL}/ws/map`);
    ws.onopen = () => setWsLive(true);
    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.type === "map_update" && !cancelled) {
          loadMapData().catch(() => {});
        }
      } catch {
        // ignore
      }
    };
    ws.onclose = () => setWsLive(false);
    return () => {
      cancelled = true;
      ws.close();
    };
  }, [loadMapData]);

  const handleMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setUserLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-6 py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#172033]">
              Interactive Disaster Map
            </h1>
            <span
              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                wsLive ? "bg-[#ECFDF5] text-[#20A477]" : "bg-[#EEF2FF] text-[#5278E8]"
              }`}
            >
              {wsLive ? "WebSocket Live Sync" : "OpenStreetMap"}
            </span>
          </div>
          <p className="text-xs text-[#475569] mt-1">
            Clustered incident markers from the database. Private reporter details are hidden.
            Demo records are explicitly labeled <strong>DEMO DATA</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleMyLocation} className="rqv-btn-outline !py-2 !px-3 !text-xs !text-[#5278E8]">
            <LocateFixed className="w-3.5 h-3.5" /> My Location
          </button>
          <button
            type="button"
            onClick={() => {
              setUserLoc(null);
              setResetTrigger((n) => n + 1);
            }}
            className="rqv-btn-outline !py-2 !px-3 !text-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset View
          </button>
          <button type="button" onClick={loadMapData} className="rqv-btn-primary !py-2 !px-3.5 !text-xs">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rqv-card p-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#172033]">
          <Filter className="w-4 h-4 text-[#5278E8]" /> Filters:
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="text-xs px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="text-xs px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white"
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>Priority: {p}</option>
          ))}
        </select>

        <label className="inline-flex items-center gap-1.5 text-xs text-[#475569] cursor-pointer ml-1">
          <input
            type="checkbox"
            checked={includeResolved}
            onChange={(e) => setIncludeResolved(e.target.checked)}
            className="rounded border-[#E5EAF2]"
          />
          Include Resolved
        </label>

        <label className="inline-flex items-center gap-1.5 text-xs text-[#20A477] font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={showResources}
            onChange={(e) => setShowResources(e.target.checked)}
            className="rounded border-[#E5EAF2]"
          />
          Show Verified Resources (Green)
        </label>

        <div className="ml-auto flex items-center gap-3 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#E92335]" /> Critical</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> High</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#5278E8]" /> Medium</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#20A477]" /> Low / Resource</span>
        </div>
      </div>

      <DisasterLeafletMap
        incidents={incidents}
        resources={showResources ? resources : []}
        userLocation={userLoc}
        resetTrigger={resetTrigger}
        heightClass="h-[580px]"
      />
    </div>
  );
}
