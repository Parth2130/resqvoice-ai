import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  Lock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import api from "../services/api";
import {
  closeResolvedIncident,
  createAssignment,
  fetchIncidentById,
  fetchResponders,
  reanalyzeIncident,
  resolveDuplicateFlag,
  reviewIncident,
} from "../services/incidentService";
import { PriorityBadge, StatusBadge } from "../components/Cards/StatusBadge";

function SecureMediaItem({ incidentId, media }) {
  const [blobUrl, setBlobUrl] = useState(null);

  useEffect(() => {
    let url = null;
    api
      .get(`/api/incidents/${incidentId}/media/${media.id}`, { responseType: "blob" })
      .then((res) => {
        url = URL.createObjectURL(res.data);
        setBlobUrl(url);
      })
      .catch(() => {});
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [incidentId, media.id]);

  if (!blobUrl) {
    return (
      <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] text-xs text-[#718096]">
        Loading {media.file_name}...
      </div>
    );
  }

  if (media.media_type === "image") {
    return (
      <div className="rounded-xl overflow-hidden border border-[#E2E8F0] bg-white">
        <img src={blobUrl} alt={media.file_name} className="w-full h-40 object-cover" />
        <div className="p-2 text-[11px] text-[#718096] truncate">{media.file_name}</div>
      </div>
    );
  }

  return (
    <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] space-y-2">
      <div className="text-xs font-semibold text-[#123B66]">{media.file_name}</div>
      <audio controls src={blobUrl} className="w-full h-9" />
      {media.transcript && (
        <div className="text-[11px] text-[#718096]">
          <strong>Transcript:</strong> {media.transcript}
        </div>
      )}
    </div>
  );
}

export default function IncidentDetails() {
  const { id } = useParams();
  const [incident, setIncident] = useState(null);
  const [responders, setResponders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Review state
  const [approvedPriority, setApprovedPriority] = useState("High");
  const [adminNotes, setAdminNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [infoPrompt, setInfoPrompt] = useState("");

  // Assignment state
  const [selectedResponderId, setSelectedResponderId] = useState("");
  const [assignInstructions, setAssignInstructions] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [inc, respList] = await Promise.all([
        fetchIncidentById(id),
        fetchResponders(),
      ]);
      setIncident(inc);
      setResponders(respList);
      const fallbackPri =
        inc.approved_priority ||
        (inc.ai_recommended_priority && inc.ai_recommended_priority !== "Unassessed"
          ? inc.ai_recommended_priority
          : inc.reporter_severity);
      setApprovedPriority(fallbackPri);
      setAdminNotes(inc.admin_notes || "");
      const recResp = inc.ai_analysis?.coordination_brief?.recommended_responders?.[0];
      if (recResp) {
        setSelectedResponderId(String(recResp.responder_id));
      } else if (respList.length > 0) {
        setSelectedResponderId(String(respList[0].id));
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  const handleAction = async (action) => {
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      const payload = { action, admin_notes: adminNotes || null };
      if (action === "verify" || action === "update_priority") {
        payload.approved_priority = approvedPriority;
      }
      if (action === "reject") {
        payload.rejection_reason = rejectionReason;
      }
      if (action === "request_clarification") {
        payload.info_request_message = infoPrompt;
      }
      const updated = await reviewIncident(id, payload);
      setIncident(updated);
      setMsg(`Action '${action}' recorded in database and audit logs.`);
    } catch (e) {
      setErr(e?.response?.data?.detail || "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleCloseIncident = async () => {
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      const updated = await closeResolvedIncident(id, adminNotes);
      setIncident(updated);
      setMsg("Resolved incident reviewed and officially CLOSED.");
    } catch (e) {
      setErr(e?.response?.data?.detail || "Could not close incident.");
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicateDecision = async (dupId, decision) => {
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      await resolveDuplicateFlag(dupId, {
        decision,
        note: adminNotes || `Admin resolved duplicate flag as ${decision}`,
      });
      await load();
      setMsg(`Duplicate flag resolved: ${decision}`);
    } catch (e) {
      setErr(e?.response?.data?.detail || "Duplicate decision failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      const recNote = incident?.ai_analysis?.coordination_brief?.assignment_draft_note || null;
      await createAssignment({
        incident_id: Number(id),
        responder_id: Number(selectedResponderId),
        admin_instructions: assignInstructions || "Respond per verified protocol and update status.",
        ai_recommendation_note: recNote,
      });
      await load();
      setMsg("Responder assignment approved and notification sent.");
    } catch (e2) {
      setErr(e2?.response?.data?.detail || "Could not create assignment.");
    } finally {
      setBusy(false);
    }
  };

  const handleReanalyze = async () => {
    setBusy(true);
    setErr("");
    try {
      const updated = await reanalyzeIncident(id);
      setIncident(updated);
      setMsg("Re-ran 6-agent AI pipeline.");
    } catch (e) {
      setErr(e?.response?.data?.detail || "AI re-analysis failed.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="rqv-card p-6 text-xs">Loading incident details...</div>;
  if (!incident) return <div className="rqv-card p-6 text-xs text-[#E63946]">Incident not found.</div>;

  const ai = incident.ai_analysis;
  const coord = ai?.coordination_brief;

  return (
    <div className="space-y-6">
      <Link to="/admin/incidents" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E73BE] hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Incident Management
      </Link>

      {msg && <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#239B77]/30 text-xs text-[#239B77] font-semibold">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#E63946]/30 text-xs text-[#E63946] font-semibold">{err}</div>}

      {/* Duplicate Flags */}
      {incident.duplicate_flags?.length > 0 && (
        <div className="p-4 rounded-2xl bg-[#FFF7ED] border border-[#FF9F43]/40 space-y-2.5 text-xs">
          <div className="flex items-center gap-2 font-bold text-[#123B66]">
            <AlertTriangle className="w-5 h-5 text-[#FF9F43] shrink-0" />
            Potential Duplicate Reports Detected (Human Decision Required — Original Reports Preserved)
          </div>
          {incident.duplicate_flags.map((d) => (
            <div key={d.id} className="p-3 rounded-xl bg-white border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong>{d.candidate_incident_code}</strong> ({d.candidate_category}) • Score: {d.similarity_score} • Decision:{" "}
                <span className="font-bold text-[#1E73BE]">{d.decision_status}</span>
                <div className="text-[11px] text-[#718096]">{d.candidate_description?.slice(0, 120)}</div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" disabled={busy} onClick={() => handleDuplicateDecision(d.id, "MARKED_DUPLICATE")} className="px-2.5 py-1 rounded bg-[#E63946] text-white font-bold text-[11px]">Mark Duplicate</button>
                <button type="button" disabled={busy} onClick={() => handleDuplicateDecision(d.id, "LINKED")} className="px-2.5 py-1 rounded bg-[#1E73BE] text-white font-bold text-[11px]">Link Reports</button>
                <button type="button" disabled={busy} onClick={() => handleDuplicateDecision(d.id, "KEPT_SEPARATE")} className="px-2.5 py-1 rounded border border-[#E2E8F0] text-[#263445] font-bold text-[11px]">Keep Separate</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: Report, Media, Location & Gemini Analysis */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rqv-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
              <div>
                <div className="text-xs font-extrabold text-[#1E73BE]">{incident.incident_code}</div>
                <h1 className="font-display font-extrabold text-xl text-[#123B66]">{incident.title}</h1>
                <div className="text-xs text-[#718096] mt-0.5">
                  Reporter: <strong>{incident.reporter_name || "Citizen"}</strong>
                  {incident.contact_phone ? ` • ${incident.contact_phone}` : ""} • Language:{" "}
                  <strong className="uppercase">{incident.language}</strong> • Input:{" "}
                  <strong className="uppercase">{incident.input_mode}</strong>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <PriorityBadge priority={incident.approved_priority || incident.ai_recommended_priority || incident.reporter_severity} />
                <StatusBadge status={incident.status} />
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase text-[#718096]">Original Citizen Report (Preserved Unchanged)</div>
              <p className="text-sm text-[#263445] leading-relaxed bg-[#F4F8FC] p-4 rounded-xl border border-[#E2E8F0]">
                {incident.description}
              </p>
              {incident.citizen_clarification_reply && (
                <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#239B77]/30 text-xs text-[#263445]">
                  <strong>Citizen Clarification Reply:</strong> {incident.citizen_clarification_reply}
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
                <div className="text-[#718096]">User Severity</div>
                <div className="mt-1"><PriorityBadge priority={incident.reporter_severity} /></div>
              </div>
              <div className="p-3 rounded-xl bg-[#EBF4FC] border border-[#1E73BE]/30">
                <div className="text-[#1E73BE] font-semibold">AI Suggested</div>
                <div className="mt-1"><PriorityBadge priority={incident.ai_recommended_priority || "Unassessed"} /></div>
              </div>
              <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#239B77]/30">
                <div className="text-[#239B77] font-semibold">Admin Approved</div>
                <div className="mt-1"><PriorityBadge priority={incident.approved_priority || "Pending"} /></div>
              </div>
            </div>

            {/* Location */}
            <div className="p-4 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] text-xs space-y-1">
              <div className="font-bold text-[#123B66] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#1E73BE]" /> Location Assessment
              </div>
              <div>Address: {incident.location?.address_text || "Not provided"}</div>
              <div>
                Coordinates:{" "}
                {incident.location?.is_coordinate_valid
                  ? `${incident.location.latitude}, ${incident.location.longitude} (Source: ${incident.location.location_source})`
                  : "Invalid or Missing"}
              </div>
            </div>

            {/* Uploaded Media */}
            {incident.media?.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase text-[#718096]">
                  Uploaded Media ({incident.media.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {incident.media.map((m) => (
                    <SecureMediaItem key={m.id} incidentId={incident.id} media={m} />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Gemini 6-Agent Analysis Card */}
          <div className="rqv-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Bot className="w-5 h-5 text-[#1E73BE]" />
                <h2 className="font-bold text-base text-[#123B66]">
                  6-Agent AI Intelligence Report
                </h2>
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                    ai?.status === "completed"
                      ? "bg-[#ECFDF5] text-[#239B77]"
                      : ai?.is_demo_fallback
                      ? "bg-[#FFF7ED] text-[#C2410C]"
                      : "bg-[#FEF2F2] text-[#E63946]"
                  }`}
                >
                  {ai?.is_demo_fallback ? "DEMO FALLBACK (NOT GEMINI)" : ai?.status || "unavailable"}
                </span>
              </div>
              <button type="button" onClick={handleReanalyze} disabled={busy} className="rqv-btn-outline !py-1.5 !px-3 !text-xs">
                <RefreshCw className="w-3.5 h-3.5" /> Re-run AI
              </button>
            </div>

            {ai?.status === "unavailable" || ai?.status === "error" || !ai ? (
              <div className="p-4 rounded-xl bg-[#FFF7ED] border border-[#FF9F43]/40 text-xs text-[#263445]">
                <strong>AI Analysis Unavailable:</strong>{" "}
                {ai?.raw_error || "GEMINI_API_KEY is not configured. Human review required."}
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#EBF4FC] border border-[#1E73BE]/30">
                  <div className="font-bold text-[#1E73BE]">Executive Summary ({ai.model_name})</div>
                  <p className="mt-1 text-[#263445]">{ai.summary}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
                    <div className="font-bold text-[#123B66]">Priority Rationale</div>
                    <p className="mt-1 text-[#718096]">{ai.priority_reason}</p>
                    {ai.confidence != null && (
                      <div className="mt-1.5 font-semibold text-[#1E73BE]">
                        Confidence: {Math.round(ai.confidence * 100)}%
                      </div>
                    )}
                  </div>
                  <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
                    <div className="font-bold text-[#123B66]">Visible Hazards & Missing Info</div>
                    <div className="mt-1 text-[#718096]">
                      Hazards: {(ai.visible_hazards || []).join(", ") || "None specified"}
                    </div>
                    <div className="mt-1 text-[#C2410C]">
                      Missing: {(ai.missing_information || []).join("; ") || "None"}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {ai?.deterministic_rules_triggered?.length > 0 && (
              <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] text-xs">
                <div className="font-bold text-[#123B66] mb-1">Deterministic Safety Rules Triggered:</div>
                <ul className="list-disc pl-4 space-y-0.5 text-[#718096]">
                  {ai.deterministic_rules_triggered.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            {coord?.recommended_responders?.length > 0 && (
              <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#239B77]/30 text-xs space-y-2">
                <div className="font-bold text-[#239B77]">
                  Coordination Agent Responder Suggestions (Requires Admin Approval)
                </div>
                {coord.recommended_responders.map((r) => (
                  <div key={r.responder_id} className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-[#E2E8F0]">
                    <div>
                      <span className="font-bold text-[#123B66]">{r.unit_name}</span> ({r.specialization})
                      <div className="text-[11px] text-[#718096]">{r.match_reason}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedResponderId(String(r.responder_id))}
                      className="text-[11px] font-bold text-[#1E73BE] hover:underline"
                    >
                      Select Unit
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Status History */}
          <div className="rqv-card p-6 space-y-3">
            <h2 className="font-bold text-sm text-[#123B66]">Verification & Status History</h2>
            {incident.status_history?.map((h) => (
              <div key={h.id} className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] flex flex-wrap justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-[#123B66]">{h.new_status.replaceAll("_", " ")}</span>
                  {h.note && <span className="text-[#718096]"> — {h.note}</span>}
                </div>
                <span className="text-[11px] text-[#718096]">{new Date(h.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT: Admin Actions & Responder Assignment */}
        <div className="space-y-6">
          <div className="rqv-card p-5 space-y-4">
            <h2 className="font-bold text-base text-[#123B66] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#1E73BE]" /> Admin Verification & Closure
            </h2>

            <div>
              <label className="block text-xs font-bold text-[#123B66] mb-1">
                Approved Priority
              </label>
              <select
                value={approvedPriority}
                onChange={(e) => setApprovedPriority(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#123B66] mb-1">
                Administrative Notes
              </label>
              <textarea
                rows={3}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Verification findings or dispatch notes..."
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAction("verify")}
                className="rqv-btn-primary !py-2 !text-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Verify Incident
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAction("update_priority")}
                className="rqv-btn-outline !py-2 !text-xs"
              >
                Save Priority
              </button>
            </div>

            {incident.status === "RESOLVED" && (
              <button
                type="button"
                disabled={busy}
                onClick={handleCloseIncident}
                className="w-full py-2.5 px-4 rounded-xl bg-[#123B66] hover:bg-[#0D2B4A] text-white font-bold text-xs flex items-center justify-center gap-2"
              >
                <Lock className="w-3.5 h-3.5" /> Review & Close Resolved Incident
              </button>
            )}

            <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
              <input
                type="text"
                value={infoPrompt}
                onChange={(e) => setInfoPrompt(e.target.value)}
                placeholder="Question for citizen (Needs Clarification)..."
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
              />
              <button
                type="button"
                disabled={busy || !infoPrompt.trim()}
                onClick={() => handleAction("request_clarification")}
                className="rqv-btn-outline w-full !py-2 !text-xs"
              >
                Request Clarification
              </button>
            </div>

            <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
              <input
                type="text"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Reason for rejection (required to reject)..."
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
              />
              <button
                type="button"
                disabled={busy || !rejectionReason.trim()}
                onClick={() => handleAction("reject")}
                className="rqv-btn-danger w-full !py-2 !text-xs"
              >
                <XCircle className="w-3.5 h-3.5" /> Reject Incident
              </button>
            </div>
          </div>

          {/* Approve Responder Assignment */}
          <form onSubmit={handleAssign} className="rqv-card p-5 space-y-4">
            <h2 className="font-bold text-base text-[#123B66] flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-[#239B77]" /> Approve Responder Assignment
            </h2>
            <p className="text-[11px] text-[#718096]">
              Incident must be VERIFIED first. Responders cannot self-assign.
            </p>
            <select
              value={selectedResponderId}
              onChange={(e) => setSelectedResponderId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white"
            >
              {responders.map((r) => (
                <option key={r.id} value={r.id} disabled={!r.is_verified || !r.is_active}>
                  {r.unit_name} ({r.organization}) — {r.availability_status}
                  {!r.is_verified ? " [Unverified]" : !r.is_active ? " [Inactive]" : ""}
                </option>
              ))}
            </select>
            <textarea
              rows={2}
              value={assignInstructions}
              onChange={(e) => setAssignInstructions(e.target.value)}
              placeholder="Admin-approved operational instructions..."
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
            />
            <button
              type="submit"
              disabled={busy || !selectedResponderId}
              className="rqv-btn-primary w-full !py-2.5 !text-xs"
            >
              Approve & Assign Responder
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
