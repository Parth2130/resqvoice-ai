import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  List,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Phone,
  Search,
} from "lucide-react";
import { fetchResources } from "../services/mapService";
import DisasterLeafletMap from "../components/Maps/DisasterLeafletMap";

const RESOURCE_CATEGORIES = [
  "All",
  "Hospitals",
  "Fire Stations",
  "Police Stations",
  "Ambulance Services",
  "Emergency Shelters",
  "Disaster Relief Centres",
];

export default function Resources() {
  const [resources, setResources] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [viewMode, setViewMode] = useState("grid");
  const [userLoc, setUserLoc] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadResources = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (category !== "All") params.category = category;
      if (userLoc) {
        params.lat = userLoc.lat;
        params.lon = userLoc.lng;
      }
      const data = await fetchResources(params);
      setResources(data);
    } finally {
      setLoading(false);
    }
  }, [search, category, userLoc]);

  useEffect(() => {
    loadResources().catch(() => {});
  }, [loadResources]);

  const handleNearbyGPS = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setUserLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#172033]">
            Emergency Resource Finder
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] mt-1">
            Verified hospitals, ambulances, fire stations, police stations, relief
            centres, rescue teams, and shelters with traceable verification sources.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleNearbyGPS}
            className="rqv-btn-outline !py-2 !px-3.5 !text-xs !text-[#5278E8]"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            {userLoc ? "Sorted by GPS Distance" : "Find Nearby (GPS)"}
          </button>
          <div className="inline-flex rounded-xl border border-[#E5EAF2] bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                viewMode === "grid" ? "bg-[#5278E8] text-white" : "text-[#475569]"
              }`}
            >
              <List className="w-3.5 h-3.5" /> Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                viewMode === "map" ? "bg-[#5278E8] text-white" : "text-[#475569]"
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" /> Map
            </button>
          </div>
        </div>
      </div>

      {/* Search + Category Filter Bar */}
      <div className="rqv-card p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#475569] absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by facility name, area, city, or capability..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5EAF2] text-sm focus:outline-none focus:border-[#5278E8]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {RESOURCE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                category === cat
                  ? "bg-[#5278E8] text-white"
                  : "bg-[#F8FAFC] text-[#475569] border border-[#E5EAF2] hover:border-[#5278E8]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {viewMode === "map" ? (
        <DisasterLeafletMap
          resources={resources}
          userLocation={userLoc}
          heightClass="h-[540px]"
        />
      ) : loading ? (
        <div className="rqv-card p-10 text-center text-sm text-[#475569]">
          Loading verified emergency resources...
        </div>
      ) : resources.length === 0 ? (
        <div className="rqv-card p-10 text-center text-sm text-[#475569]">
          No resources matched your filter criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {resources.map((res) => (
            <div key={res.id} className="rqv-card-hover p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#5278E8]">
                    {res.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#20A477]">
                    <CheckCircle2 className="w-3 h-3" />
                    {res.verification_status}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-base text-[#172033]">{res.name}</h3>
                  <div className="flex items-start gap-1.5 text-xs text-[#475569] mt-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#5278E8]" />
                    <span>
                      {res.address}, {res.city}, {res.state}
                    </span>
                  </div>
                  {res.distance_km != null && (
                    <div className="text-[11px] font-bold text-[#5278E8] mt-1">
                      Approx. {res.distance_km} km from your location
                    </div>
                  )}
                </div>

                {res.description && (
                  <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2] text-xs text-[#475569] leading-relaxed">
                    {res.description}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#E5EAF2] space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <a
                    href={`tel:${res.contact_phone.split("/")[0].trim()}`}
                    className="inline-flex items-center gap-1.5 font-bold text-[#5278E8] hover:underline"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {res.contact_phone}
                  </a>
                  <span className="text-[11px] text-[#475569]">
                    Verified {new Date(res.last_verified_date).toLocaleDateString()}
                  </span>
                </div>
                <div className="text-[11px] text-[#475569] truncate">
                  Source: <span className="font-medium">{res.source_name}</span>
                  {res.is_demo && (
                    <span className="ml-2 px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#5278E8] font-bold text-[10px]">
                      DEMO RECORD
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
