import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, CheckCircle2, Clock, FileText, Radio, ShieldAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { fetchMyIncidents } from "../services/incidentService";
import { PriorityBadge, StatusBadge } from "../components/Cards/StatusBadge";

export default function CitizenDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({ counts: { total: 0, pending: 0, active: 0, resolved: 0 }, items: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyIncidents()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const { counts, items } = data;

  return (
    <div className="space-y-6">
      <div className="rqv-card p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl text-[#172033]">
            Welcome, {user?.full_name}
          </h1>
          <p className="text-xs text-[#475569] mt-1">
            Report emergencies, share GPS coordinates with consent, and track live response progress.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/report" className="rqv-btn-primary !text-xs">
            <ShieldAlert className="w-4 h-4" /> Report Emergency
          </Link>
          <Link to="/sos" className="rqv-btn-danger !text-xs">
            <Radio className="w-4 h-4" /> SOS Distress
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "My Reported Incidents", value: counts.total, icon: FileText, color: "text-[#172033]" },
          { label: "Pending Reports", value: counts.pending, icon: Clock, color: "text-amber-600" },
          { label: "Active Reports", value: counts.active, icon: Activity, color: "text-[#5278E8]" },
          { label: "Resolved Reports", value: counts.resolved, icon: CheckCircle2, color: "text-[#20A477]" },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rqv-card p-4">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-[#475569]">
                <span>{c.label}</span>
                <Icon className="w-4 h-4 text-[#5278E8]" />
              </div>
              <div className={`text-3xl font-extrabold mt-2 ${c.color}`}>
                {loading ? "—" : c.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Activity */}
      <div className="rqv-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base text-[#172033]">Recent Activity</h2>
          <Link to="/citizen/incidents" className="text-xs font-semibold text-[#5278E8] hover:underline">
            View All →
          </Link>
        </div>
        {loading ? (
          <p className="text-xs text-[#475569] py-4">Loading your reports...</p>
        ) : items.length === 0 ? (
          <div className="text-center py-8 text-xs text-[#475569]">
            You haven&apos;t submitted any emergency reports yet.
          </div>
        ) : (
          <div className="space-y-3">
            {items.slice(0, 5).map((inc) => (
              <Link
                key={inc.id}
                to={`/citizen/incidents/${inc.id}`}
                className="block p-4 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2] hover:border-[#5278E8] transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#172033]">
                      {inc.incident_code} • {inc.category}
                    </div>
                    <div className="text-[11px] text-[#475569] mt-0.5 line-clamp-1">
                      {inc.description}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={inc.approved_priority || inc.ai_recommended_priority || inc.reporter_severity} />
                    <StatusBadge status={inc.status} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
