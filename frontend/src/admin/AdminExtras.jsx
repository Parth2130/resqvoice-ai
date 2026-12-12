import { useEffect, useState } from "react";
import { Bell, CheckCheck, RefreshCw, RotateCcw, Settings } from "lucide-react";
import { useNotifications } from "../context/NotificationContext";
import { getSystemHealth } from "../services/aiService";
import { fetchAnalyticsSummary, resetDemoEnvironment } from "../services/incidentService";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function AdminNotifications() {
  const { notifications, unreadCount, markRead, markAllRead, refresh } = useNotifications();

  return (
    <div className="rqv-card p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-xl text-[#123B66] flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#1E73BE]" /> Command Centre Notifications ({unreadCount} unread)
          </h1>
          <p className="text-xs text-[#718096]">
            Real-time WebSocket & database alerts for new reports, SOS, duplicates, and responder actions.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={refresh} className="rqv-btn-outline !py-1.5 !px-3 !text-xs">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button type="button" onClick={markAllRead} className="rqv-btn-primary !py-1.5 !px-3 !text-xs">
            <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
          </button>
        </div>
      </div>

      {notifications.length === 0 ? (
        <p className="text-xs text-[#718096] py-8 text-center">No notifications recorded.</p>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
                n.is_read ? "bg-[#F4F8FC] border-[#E2E8F0]" : "bg-[#EBF4FC] border-[#1E73BE]/40"
              }`}
            >
              <div>
                <div className="font-bold text-[#123B66]">{n.title}</div>
                <div className="text-[#263445] mt-0.5">{n.message}</div>
                <div className="text-[11px] text-[#718096] mt-1">
                  {new Date(n.created_at).toLocaleString()}
                </div>
              </div>
              {!n.is_read && (
                <button type="button" onClick={() => markRead(n.id)} className="rqv-btn-outline !py-1 !px-3 !text-[11px]">
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminAnalytics() {
  const [summary, setSummary] = useState(null);
  useEffect(() => {
    fetchAnalyticsSummary().then(setSummary).catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <div className="rqv-card p-6">
        <h1 className="font-display font-extrabold text-xl text-[#123B66]">
          Operational Analytics & Performance
        </h1>
        <p className="text-xs text-[#718096] mt-0.5">
          All counts and timings are computed strictly from PostgreSQL / SQLite database records.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 text-xs">
          <div className="p-3.5 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
            <div className="text-[#718096]">SOS Alerts</div>
            <div className="text-2xl font-extrabold text-[#E63946] mt-1">{summary?.kpis?.sos_count ?? 0}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
            <div className="text-[#718096]">Resolution Rate</div>
            <div className="text-2xl font-extrabold text-[#239B77] mt-1">{summary?.kpis?.resolution_rate_pct ?? 0}%</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
            <div className="text-[#718096]">Closed Incidents</div>
            <div className="text-2xl font-extrabold text-[#123B66] mt-1">{summary?.kpis?.closed_incidents ?? 0}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
            <div className="text-[#718096]">Verified Units</div>
            <div className="text-2xl font-extrabold text-[#1E73BE] mt-1">{summary?.kpis?.verified_responders_total ?? 0}</div>
          </div>
        </div>
      </div>

      <div className="rqv-card p-6">
        <h2 className="font-bold text-sm text-[#123B66] mb-3">Incidents by Lifecycle Status</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summary?.by_status || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="status" tick={{ fontSize: 10 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#1E73BE" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

export function AdminSettings() {
  const [health, setHealth] = useState(null);
  const [resetMsg, setResetMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getSystemHealth().then(setHealth).catch(() => {});
  }, []);

  const handleResetDemo = async () => {
    if (!window.confirm("Reset isolated [DEMO] incidents and resources to initial sample state?")) return;
    setBusy(true);
    setResetMsg("");
    try {
      const res = await resetDemoEnvironment();
      setResetMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rqv-card p-6 space-y-4">
        <h1 className="font-display font-extrabold text-xl text-[#123B66] flex items-center gap-2">
          <Settings className="w-5 h-5 text-[#1E73BE]" /> System Integrations & Safety Policy
        </h1>
        {health && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {Object.entries(health.integrations || {}).map(([key, val]) => (
              <div key={key} className="p-3.5 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] flex items-center justify-between">
                <span className="font-bold text-[#123B66] uppercase">{key.replaceAll("_", " ")}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#EBF4FC] text-[#1E73BE] font-bold">
                  {val.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rqv-card p-6 space-y-3 border-l-4 border-l-[#FF9F43]">
        <h2 className="font-bold text-base text-[#123B66]">Isolated Demo Mode Environment</h2>
        <p className="text-xs text-[#718096]">
          Demo Mode uses synthetic incidents (<code>is_demo = true</code>) and test accounts only, never mixed
          with live operational submissions. You can reset the sample dataset below during evaluation.
        </p>
        {resetMsg && <div className="p-3 rounded-xl bg-[#ECFDF5] text-xs text-[#239B77] font-semibold">{resetMsg}</div>}
        <button type="button" disabled={busy} onClick={handleResetDemo} className="rqv-btn-outline !text-xs">
          <RotateCcw className="w-4 h-4" /> {busy ? "Resetting Demo Data..." : "Reset Demo Data"}
        </button>
      </div>
    </div>
  );
}
