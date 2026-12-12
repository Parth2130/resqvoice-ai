import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fetchAdminDashboard, fetchAdminIncidents } from "../services/incidentService";
import { PriorityBadge, StatusBadge } from "../components/Cards/StatusBadge";

const SEV_COLORS = {
  Critical: "#E63946",
  High: "#FF9F43",
  Medium: "#EAB308",
  Low: "#239B77",
  Unassessed: "#718096",
};

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null);
  const [pendingQueue, setPendingQueue] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [s, inc] = await Promise.all([
        fetchAdminDashboard(),
        fetchAdminIncidents({ status: "PENDING_VERIFICATION", page_size: 6 }),
      ]);
      setSummary(s);
      setPendingQueue(inc.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const kpis = summary?.kpis || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl text-[#123B66]">
            Command Centre Overview
          </h1>
          <p className="text-xs text-[#718096]">
            Live database metrics — human-supervised triage, verification & responder coordination.
          </p>
        </div>
        <button type="button" onClick={load} className="rqv-btn-outline !py-2 !px-3.5 !text-xs">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {/* 6 Required Database KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Total Incidents", val: kpis.total_incidents ?? "—", icon: Activity, color: "text-[#123B66]" },
          { label: "Pending Verification", val: kpis.pending_verification ?? "—", icon: Clock, color: "text-[#FF9F43]" },
          { label: "Critical Incidents", val: kpis.critical_alerts ?? "—", icon: AlertTriangle, color: "text-[#E63946]" },
          { label: "Verified Incidents", val: kpis.verified_incidents ?? "—", icon: ShieldCheck, color: "text-[#1E73BE]" },
          { label: "Active Incidents", val: kpis.active_incidents ?? "—", icon: Activity, color: "text-[#1E73BE]" },
          { label: "Resolved Incidents", val: kpis.resolved_incidents ?? "—", icon: CheckCircle2, color: "text-[#239B77]" },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rqv-card p-4">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-[#718096]">
                <span>{k.label}</span>
                <Icon className="w-3.5 h-3.5 text-[#1E73BE]" />
              </div>
              <div className={`text-2xl font-extrabold mt-2 ${k.color}`}>{k.val}</div>
            </div>
          );
        })}
      </div>

      {/* Response Performance + Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rqv-card p-5">
          <h2 className="font-bold text-sm text-[#123B66] mb-3">Incident Category Distribution</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary?.by_category || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="category" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={52} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#1E73BE" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rqv-card p-5">
          <h2 className="font-bold text-sm text-[#123B66] mb-3">Priority Distribution</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={(summary?.by_severity || []).filter((d) => d.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={78}
                >
                  {(summary?.by_severity || [])
                    .filter((d) => d.value > 0)
                    .map((entry) => (
                      <Cell key={entry.name} fill={SEV_COLORS[entry.name] || "#1E73BE"} />
                    ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rqv-card p-5">
          <h2 className="font-bold text-sm text-[#123B66] mb-3">7-Day Incident Trends</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={summary?.daily_trends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Line type="monotone" dataKey="reported" stroke="#1E73BE" strokeWidth={2} name="Reported" />
                <Line type="monotone" dataKey="resolved" stroke="#239B77" strokeWidth={2} name="Resolved" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rqv-card p-5 space-y-4">
          <h2 className="font-bold text-sm text-[#123B66]">Resolution Status & Response Performance</h2>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
              <div className="text-[#718096]">Resolution Rate</div>
              <div className="text-lg font-extrabold text-[#239B77] mt-1">
                {kpis.resolution_rate_pct ?? 0}%
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
              <div className="text-[#718096]">Avg Verify Time</div>
              <div className="text-lg font-extrabold text-[#1E73BE] mt-1">
                {kpis.avg_verification_minutes != null ? `${kpis.avg_verification_minutes}m` : "—"}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
              <div className="text-[#718096]">Avg Resolve Time</div>
              <div className="text-lg font-extrabold text-[#123B66] mt-1">
                {kpis.avg_resolution_minutes != null ? `${kpis.avg_resolution_minutes}m` : "—"}
              </div>
            </div>
          </div>
          <div className="h-32">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary?.response_progress || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="stage" tick={{ fontSize: 9 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#239B77" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Pending Verification Queue Preview */}
      <div className="rqv-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base text-[#123B66]">
            Pending Verification Queue
          </h2>
          <Link to="/admin/verification" className="text-xs font-bold text-[#1E73BE] hover:underline">
            Open Verification Workspace →
          </Link>
        </div>

        {pendingQueue.length === 0 ? (
          <p className="text-xs text-[#718096] py-4">No incidents awaiting verification.</p>
        ) : (
          <div className="space-y-2.5">
            {pendingQueue.map((inc) => (
              <div
                key={inc.id}
                className="p-3.5 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-bold text-[#123B66]">
                    {inc.incident_code} • {inc.category}
                    {inc.is_sos && (
                      <span className="ml-2 px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#E63946] text-[10px]">
                        SOS
                      </span>
                    )}
                    {inc.duplicate_of_id && (
                      <span className="ml-2 px-2 py-0.5 rounded-full bg-[#FFF7ED] text-[#C2410C] text-[10px]">
                        Possible Duplicate
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#718096] line-clamp-1 mt-0.5">
                    {inc.description}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={inc.ai_recommended_priority || inc.reporter_severity} />
                  <StatusBadge status={inc.status} />
                  <Link
                    to={`/admin/incidents/${inc.id}`}
                    className="rqv-btn-primary !py-1.5 !px-3 !text-xs"
                  >
                    Review
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
