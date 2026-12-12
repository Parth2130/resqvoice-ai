import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Bot, CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import {
  fetchAdminDuplicates,
  fetchAdminIncidents,
  resolveDuplicateFlag,
  reviewIncident,
} from "../services/incidentService";
import { PriorityBadge, StatusBadge } from "../components/Cards/StatusBadge";

export default function VerificationQueue() {
  const [queue, setQueue] = useState([]);
  const [duplicates, setDuplicates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const [incRes, dupRes] = await Promise.all([
        fetchAdminIncidents({ status: "PENDING_VERIFICATION", page_size: 25 }),
        fetchAdminDuplicates({ decision_status: "FLAGGED" }),
      ]);
      setQueue(incRes.items || []);
      setDuplicates(dupRes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const quickDecision = async (inc, action) => {
    setErr("");
    setMsg("");
    try {
      if (action === "verify") {
        await reviewIncident(inc.id, {
          action: "verify",
          approved_priority:
            inc.ai_recommended_priority && inc.ai_recommended_priority !== "Unassessed"
              ? inc.ai_recommended_priority
              : inc.reporter_severity,
          admin_notes: "Verified from Verification Queue.",
        });
        setMsg(`${inc.incident_code} verified.`);
      } else if (action === "request_clarification") {
        const promptText = window.prompt("Enter clarification question for the citizen:");
        if (!promptText) return;
        await reviewIncident(inc.id, {
          action: "request_clarification",
          info_request_message: promptText,
        });
        setMsg(`Clarification requested for ${inc.incident_code}.`);
      } else if (action === "reject") {
        const reason = window.prompt("Enter reason for rejecting this report:");
        if (!reason) return;
        await reviewIncident(inc.id, {
          action: "reject",
          rejection_reason: reason,
        });
        setMsg(`${inc.incident_code} rejected.`);
      }
      await load();
    } catch (e) {
      setErr(e?.response?.data?.detail || "Action failed.");
    }
  };

  const handleDuplicateDecision = async (dupId, decision) => {
    setErr("");
    setMsg("");
    try {
      await resolveDuplicateFlag(dupId, {
        decision,
        note: `Reviewed in Verification Queue: ${decision}`,
      });
      setMsg(`Duplicate decision recorded: ${decision}`);
      await load();
    } catch (e) {
      setErr(e?.response?.data?.detail || "Could not record duplicate decision.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl text-[#123B66]">
          Human Verification Queue
        </h1>
        <p className="text-xs text-[#718096]">
          Compare original citizen submissions alongside AI recommendations. Every decision is audit-logged.
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#239B77]/30 text-xs text-[#239B77] font-semibold">
          {msg}
        </div>
      )}
      {err && (
        <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#E63946]/30 text-xs text-[#E63946] font-semibold">
          {err}
        </div>
      )}

      {/* Flagged Duplicate Review Section */}
      {duplicates.length > 0 && (
        <div className="rqv-card p-5 space-y-3 border-l-4 border-l-[#FF9F43]">
          <div className="flex items-center gap-2 text-sm font-bold text-[#123B66]">
            <AlertTriangle className="w-4 h-4 text-[#FF9F43]" /> Potential Duplicate Reports ({duplicates.length})
          </div>
          {duplicates.map((d) => (
            <div key={d.id} className="p-3.5 rounded-xl bg-[#FFF7ED] border border-[#FF9F43]/40 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="font-bold text-[#123B66]">
                  {d.incident_code} ↔ {d.candidate_incident_code} (Score: {d.similarity_score})
                </div>
                <div className="text-[#718096]">
                  Candidate: {d.candidate_category} — {d.candidate_description?.slice(0, 120)}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleDuplicateDecision(d.id, "MARKED_DUPLICATE")}
                  className="px-3 py-1.5 rounded-lg bg-[#E63946] text-white font-bold"
                >
                  Mark Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicateDecision(d.id, "LINKED")}
                  className="px-3 py-1.5 rounded-lg bg-[#1E73BE] text-white font-bold"
                >
                  Link Reports
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicateDecision(d.id, "KEPT_SEPARATE")}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-[#263445] font-bold"
                >
                  Keep Separate
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Side-by-Side Verification Cards */}
      {loading ? (
        <div className="rqv-card p-6 text-xs text-[#718096]">Loading queue...</div>
      ) : queue.length === 0 ? (
        <div className="rqv-card p-8 text-center text-xs text-[#718096]">
          All reports have been reviewed. Verification queue is empty.
        </div>
      ) : (
        <div className="space-y-4">
          {queue.map((inc) => (
            <div key={inc.id} className="rqv-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                <div>
                  <span className="text-xs font-extrabold text-[#1E73BE]">{inc.incident_code}</span>
                  <h2 className="font-bold text-base text-[#123B66]">{inc.category}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={inc.ai_recommended_priority || inc.reporter_severity} />
                  <StatusBadge status={inc.status} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] space-y-1.5">
                  <div className="font-bold text-[#123B66]">Original Citizen Report</div>
                  <p className="text-[#263445]">{inc.description}</p>
                  <div className="text-[#718096]">
                    Severity: <strong>{inc.reporter_severity}</strong> • Location:{" "}
                    {inc.location?.address_text || "Not specified"}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#EBF4FC] border border-[#1E73BE]/30 space-y-1.5">
                  <div className="font-bold text-[#1E73BE] flex items-center gap-1.5">
                    <Bot className="w-3.5 h-3.5" /> AI Suggestions ({inc.ai_analysis?.status || "unavailable"})
                  </div>
                  <p className="text-[#263445]">
                    {inc.ai_analysis?.summary || inc.ai_analysis?.raw_error || "AI unavailable."}
                  </p>
                  {inc.ai_analysis?.missing_information?.length > 0 && (
                    <div className="text-[#C2410C]">
                      Missing: {inc.ai_analysis.missing_information.join("; ")}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <Link to={`/admin/incidents/${inc.id}`} className="text-xs font-bold text-[#1E73BE] hover:underline">
                  Inspect Full Media & Assign Responder →
                </Link>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => quickDecision(inc, "verify")}
                    className="rqv-btn-primary !py-1.5 !px-3.5 !text-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                  </button>
                  <button
                    type="button"
                    onClick={() => quickDecision(inc, "request_clarification")}
                    className="rqv-btn-outline !py-1.5 !px-3.5 !text-xs"
                  >
                    <HelpCircle className="w-3.5 h-3.5" /> Request Clarification
                  </button>
                  <button
                    type="button"
                    onClick={() => quickDecision(inc, "reject")}
                    className="rqv-btn-danger !py-1.5 !px-3.5 !text-xs"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
