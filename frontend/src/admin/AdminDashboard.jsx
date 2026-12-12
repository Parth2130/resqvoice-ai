import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fetchAdminIncidents, fetchAnalyticsSummary } from "../services/incidentService";
import { PriorityBadge, StatusBadge } from "../components/Cards/StatusBadge";

const SEV_COLORS = { Critical: "#E92335", High: "#F59E0B", Medium: "#5278E8", Low: "#20A477" };

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null);
  const [pendingQueue, setPendingQueue] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [s, inc] = await Promise.all([
        fetchAnalyticsSummary(),
        fetchAdminIncidents({ status: "Pending Verification", page_size: 6 }),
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
          <h1 className="font-display font-extrabold text-2xl text-[#172033]">
            Command Centre Overview
          </h1>
          <p className="text-xs text-[#475569]">
            Human-supervised emergency triage, verification & responder coordination.
          </p>
        </div>
        <button type="button" onClick={load} className="rqv-btn-outline !py-2 !px-3.5 !text-xs">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Total Incidents", val: kpis.total_incidents ?? "—", icon: Activity, color: "text-[#172033]" },
          { label: "Active Incidents", val: kpis.active_incidents ?? "—", icon: Activity, color: "text-[#5278E8]" },
          { label: "Critical Alerts", val: kpis.critical_alerts ?? "—", icon: AlertTriangle, color: "text-[#E92335]" },
          { label: "Pending Review", val: kpis.pending_verification ?? "—", icon: Clock, color: "text-amber-600" },
          { label: "Assigned Units", val: kpis.assigned_responders ?? "—", icon: Users, color: "text-[#172033]" },
          { label: "Resolved", val: kpis.resolved_incidents ?? "—", icon: CheckCircle2, color: "text-[#20A477]" },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rqv-card p-4">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-[#475569]">
                <span>{k.label}</span>
                <Icon className="w-3.5 h-3.5 text-[#5278E8]" />
              </div>
              <div className={`text-2xl font-extrabold mt-2 ${k.color}`}>{k.val}</div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rqv-card p-5">
          <h2 className="font-bold text-sm text-[#172033] mb-3">Incidents by Category</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary?.by_category || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF2" />
                <XAxis dataKey="category" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={50} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#5278E8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rqv-card p-5">
          <h2 className="font-bold text-sm text-[#172033] mb-3">Severity Distribution</h2>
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
                      <Cell key={entry.name} fill={SEV_COLORS[entry.name] || "#5278E8"} />
                    ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Pending Verification Queue */}
      <div className="rqv-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base text-[#172033]">
            Pending Verification Queue
          </h2>
          <Link to="/admin/incidents" className="text-xs font-bold text-[#5278E8] hover:underline">
            Open Full Incident Table →
          </Link>
        </div>

        {pendingQueue.length === 0 ? (
          <p className="text-xs text-[#475569] py-4">No incidents awaiting verification.</p>
        ) : (
          <div className="space-y-2.5">
            {pendingQueue.map((inc) => (
              <div
                key={inc.id}
                className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2] flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-bold text-[#172033]">
                    {inc.incident_code} • {inc.category}
                    {inc.is_sos && (
                      <span className="ml-2 px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#E92335] text-[10px]">
                        SOS
                      </span>
                    )}
                    {inc.duplicate_of_id && (
                      <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px]">
                        Possible Duplicate
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#475569] line-clamp-1 mt-0.5">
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
