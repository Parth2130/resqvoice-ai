import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  LocateFixed,
  RefreshCw,
  RotateCcw,
  Users,
} from "lucide-react";
import { fetchAnalyticsSummary } from "../services/incidentService";
import { fetchPublicMapIncidents } from "../services/mapService";
import DisasterLeafletMap from "../components/Maps/DisasterLeafletMap";

const SEVERITY_COLORS = {
  Critical: "#E92335",
  High: "#F59E0B",
  Medium: "#5278E8",
  Low: "#20A477",
};

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [mapIncidents, setMapIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userLoc, setUserLoc] = useState(null);
  const [resetTrigger, setResetTrigger] = useState(0);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [summary, mapData] = await Promise.all([
        fetchAnalyticsSummary(),
        fetchPublicMapIncidents({ include_resolved: false }),
      ]);
      setData(summary);
      setMapIncidents(mapData);
    } catch {
      // handled gracefully in UI
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const requestMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setUserLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    });
  };

  const kpis = data?.kpis || {};

  const kpiCards = [
    {
      label: "Total Incidents",
      value: kpis.total_incidents ?? "—",
      sub: "Logged in database",
      color: "text-[#172033]",
      icon: Activity,
      badge: "bg-[#EEF2FF] text-[#5278E8]",
    },
    {
      label: "Active Incidents",
      value: kpis.active_incidents ?? "—",
      sub: "Verified / Assigned / On Scene",
      color: "text-[#5278E8]",
      icon: Activity,
      badge: "bg-[#EFF6FF] text-[#5278E8]",
    },
    {
      label: "Critical Alerts",
      value: kpis.critical_alerts ?? "—",
      sub: "Immediate command review",
      color: "text-[#E92335]",
      icon: AlertTriangle,
      badge: "bg-[#FEF2F2] text-[#E92335]",
    },
    {
      label: "Pending Verification",
      value: kpis.pending_verification ?? "—",
      sub: "Awaiting human triage",
      color: "text-amber-600",
      icon: Clock,
      badge: "bg-amber-50 text-amber-600",
    },
    {
      label: "Assigned Responders",
      value: kpis.assigned_responders ?? "—",
      sub: `${kpis.verified_responders_total ?? 0} verified units total`,
      color: "text-[#172033]",
      icon: Users,
      badge: "bg-[#EEF2FF] text-[#5278E8]",
    },
    {
      label: "Resolved Incidents",
      value: kpis.resolved_incidents ?? "—",
      sub: `${kpis.resolution_rate_pct ?? 0}% resolution rate`,
      color: "text-[#20A477]",
      icon: CheckCircle2,
      badge: "bg-[#ECFDF5] text-[#20A477]",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#172033]">
              Disaster Operations Analytics
            </h1>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#5278E8]">
              LIVE DB TELEMETRY
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#475569] mt-1">
            Real-time incident distribution, severity breakdowns, and response
            trends grounded in verified database records.
          </p>
        </div>

        <button
          type="button"
          onClick={loadAll}
          disabled={loading}
          className="rqv-btn-outline !py-2 !px-4 !text-xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Analytics
        </button>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rqv-card p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#475569]">
                  {c.label}
                </span>
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${c.badge}`}>
                  <Icon className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className={`text-3xl font-extrabold mt-2 ${c.color}`}>{c.value}</div>
              <div className="text-[11px] text-[#475569] mt-1">{c.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rqv-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-[#172033]">
              Incidents by Hazard Category
            </h2>
            <span className="text-[11px] text-[#475569]">Volume Count</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.by_category || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF2" />
                <XAxis dataKey="category" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={55} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#5278E8" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rqv-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-[#172033]">
              Severity Distribution
            </h2>
            <span className="text-[11px] text-[#475569]">Priority Grades</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={(data?.by_severity || []).filter((d) => d.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={88}
                  paddingAngle={4}
                >
                  {(data?.by_severity || [])
                    .filter((d) => d.value > 0)
                    .map((entry) => (
                      <Cell key={entry.name} fill={SEVERITY_COLORS[entry.name] || "#5278E8"} />
                    ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Incident Status, Daily Trends, Response Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rqv-card p-5 space-y-3">
          <h2 className="font-bold text-sm text-[#172033]">Incident Status</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.by_status || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF2" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="status" width={115} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#60A5FA" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rqv-card p-5 space-y-3">
          <h2 className="font-bold text-sm text-[#172033]">Daily Incident Trends (7 Days)</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data?.daily_trends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF2" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="reported" stroke="#5278E8" strokeWidth={2.5} name="Reported" />
                <Line type="monotone" dataKey="resolved" stroke="#20A477" strokeWidth={2.5} name="Resolved" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rqv-card p-5 space-y-3">
          <h2 className="font-bold text-sm text-[#172033]">Response Progress Pipeline</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.response_progress || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF2" />
                <XAxis dataKey="stage" tick={{ fontSize: 9 }} interval={0} angle={-15} textAnchor="end" height={45} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#20A477" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Geospatial Map Card (Screenshot 6) */}
      <div className="rqv-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-bold text-base text-[#172033]">
                Live Geospatial Emergency Map
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#20A477]">
                OpenStreetMap Real-Time
              </span>
            </div>
            <p className="text-xs text-[#475569] mt-0.5">
              Displaying verified & pending database incidents with valid coordinates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={requestMyLocation}
              className="rqv-btn-outline !py-1.5 !px-3 !text-xs !text-[#5278E8]"
            >
              <LocateFixed className="w-3.5 h-3.5" /> My Location
            </button>
            <button
              type="button"
              onClick={() => {
                setUserLoc(null);
                setResetTrigger((t) => t + 1);
              }}
              className="rqv-btn-outline !py-1.5 !px-3 !text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset View
            </button>
            <Link to="/map" className="rqv-btn-primary !py-1.5 !px-3.5 !text-xs">
              Full Command Map <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <DisasterLeafletMap
          incidents={mapIncidents}
          userLocation={userLoc}
          resetTrigger={resetTrigger}
          heightClass="h-[420px]"
        />
      </div>
    </div>
  );
}
