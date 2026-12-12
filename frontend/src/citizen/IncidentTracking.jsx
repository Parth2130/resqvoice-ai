import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Bot, CheckCircle2, MapPin, Send } from "lucide-react";
import { fetchIncidentById, submitCitizenClarification } from "../services/incidentService";
import { PriorityBadge, StatusBadge } from "../components/Cards/StatusBadge";

export default function IncidentTracking() {
  const { id } = useParams();
  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    fetchIncidentById(id)
      .then(setIncident)
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleClarify = async (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      const updated = await submitCitizenClarification(id, reply);
      setIncident(updated);
      setReply("");
      setMsg("Clarification submitted and routed back to verification queue.");
    } catch (e2) {
      setErr(e2?.response?.data?.detail || "Could not submit clarification.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="rqv-card p-6 text-xs">Loading incident timeline...</div>;
  if (!incident) return <div className="rqv-card p-6 text-xs text-[#E63946]">Incident not found.</div>;

  return (
    <div className="space-y-5">
      <Link to="/citizen/incidents" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E73BE] hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to My Reports
      </Link>

      {msg && (
        <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#239B77]/30 text-xs text-[#239B77] font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}
      {err && (
        <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#E63946]/30 text-xs text-[#E63946] font-semibold">
          {err}
        </div>
      )}

      <div className="rqv-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
          <div>
            <div className="text-xs font-extrabold text-[#1E73BE]">{incident.incident_code}</div>
            <h1 className="font-display font-extrabold text-xl text-[#123B66]">{incident.title}</h1>
            <div className="text-[11px] text-[#718096] mt-0.5">
              Submitted: {new Date(incident.created_at).toLocaleString()} • Language: {incident.language?.toUpperCase()}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <PriorityBadge priority={incident.approved_priority || incident.ai_recommended_priority || incident.reporter_severity} />
            <StatusBadge status={incident.status} />
          </div>
        </div>

        <p className="text-sm text-[#263445] leading-relaxed bg-[#F4F8FC] p-4 rounded-xl border border-[#E2E8F0]">
          {incident.description}
        </p>

        {incident.status === "NEEDS_CLARIFICATION" && (
          <form onSubmit={handleClarify} className="p-4 rounded-xl bg-[#FFF7ED] border border-[#FF9F43]/40 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#C2410C]">
              <AlertTriangle className="w-4 h-4" /> Administrator Requested Additional Details
            </div>
            <p className="text-xs text-[#263445]">
              {incident.clarification_request || "Please provide additional landmarks, injury status, or access details."}
            </p>
            <textarea
              rows={3}
              required
              minLength={3}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="Provide clarification for the command centre..."
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white"
            />
            <button type="submit" disabled={busy} className="rqv-btn-primary !py-2 !px-4 !text-xs">
              <Send className="w-3.5 h-3.5" /> {busy ? "Submitting..." : "Send Clarification"}
            </button>
          </form>
        )}

        {incident.location && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#718096]">
            <MapPin className="w-4 h-4 text-[#1E73BE]" />
            <span>{incident.location.address_text || "Manual / Coordinate location"}</span>
            {incident.location.latitude != null && (
              <span>
                ({incident.location.latitude}, {incident.location.longitude})
              </span>
            )}
          </div>
        )}

        {incident.ai_analysis && (
          <div className="p-4 rounded-xl bg-[#EBF4FC] border border-[#1E73BE]/30 text-xs space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#1E73BE] flex items-center gap-1.5">
                <Bot className="w-4 h-4" /> AI Assistive Summary ({incident.ai_analysis.status})
              </span>
              {incident.ai_analysis.is_demo_fallback && (
                <span className="px-2 py-0.5 rounded-full bg-[#FFF7ED] text-[#C2410C] text-[10px] font-bold">
                  DEMO FALLBACK (NOT GEMINI)
                </span>
              )}
            </div>
            <p className="text-[#263445]">
              {incident.ai_analysis.summary || incident.ai_analysis.raw_error || "AI summary unavailable; report saved safely."}
            </p>
          </div>
        )}

        <div className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#718096]">
            Incident Status Timeline
          </h2>
          {incident.status_history?.map((h) => (
            <div key={h.id} className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] flex flex-wrap justify-between gap-2 text-xs">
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
    </div>
  );
}
