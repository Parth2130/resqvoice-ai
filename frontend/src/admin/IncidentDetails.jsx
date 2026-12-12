import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import api from "../services/api";
import {
  createAssignment,
  fetchIncidentById,
  fetchResponders,
  reanalyzeIncident,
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
      <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2] text-xs text-[#475569]">
        Loading {media.file_name}...
      </div>
    );
  }

  if (media.media_type === "image") {
    return (
      <div className="rounded-xl overflow-hidden border border-[#E5EAF2] bg-white">
        <img src={blobUrl} alt={media.file_name} className="w-full h-40 object-cover" />
        <div className="p-2 text-[11px] text-[#475569] truncate">{media.file_name}</div>
      </div>
    );
  }

  return (
    <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2] space-y-2">
      <div className="text-xs font-semibold text-[#172033]">{media.file_name}</div>
      <audio controls src={blobUrl} className="w-full h-9" />
      {media.transcript && (
        <div className="text-[11px] text-[#475569]">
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
      setApprovedPriority(inc.approved_priority || inc.ai_recommended_priority || inc.reporter_severity);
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
      if (action === "request_info") {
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
  if (!incident) return <div className="rqv-card p-6 text-xs text-[#E92335]">Incident not found.</div>;

  const ai = incident.ai_analysis;
  const coord = ai?.coordination_brief;

  return (
    <div className="space-y-6">
      <Link to="/admin/incidents" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5278E8] hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Incident Queue
      </Link>

      {msg && <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#20A477]/30 text-xs text-[#20A477] font-semibold">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#DC3545]/30 text-xs text-[#DC3545] font-semibold">{err}</div>}

      {incident.duplicate_of_id && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-2.5 text-xs text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          <span>
            <strong>Duplicate Detection Flag:</strong> Similar report detected (Incident #{incident.duplicate_of_id}, similarity score {incident.duplicate_score}). Flagged for operator review — NOT auto-discarded.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: Report, Media, Location & Gemini Analysis */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rqv-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5EAF2]">
              <div>
                <div className="text-xs font-extrabold text-[#5278E8]">{incident.incident_code}</div>
                <h1 className="font-display font-extrabold text-xl text-[#172033]">{incident.title}</h1>
                <div className="text-xs text-[#475569] mt-0.5">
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
              <div className="text-xs font-bold uppercase text-[#475569]">Citizen Report</div>
              <p className="text-sm text-[#172033] leading-relaxed bg-[#F8FAFC] p-4 rounded-xl border border-[#E5EAF2]">
                {incident.description}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2]">
                <div className="text-[#475569]">User Severity</div>
                <div className="mt-1"><PriorityBadge priority={incident.reporter_severity} /></div>
              </div>
              <div className="p-3 rounded-xl bg-[#EFF6FF] border border-[#60A5FA]/40">
                <div className="text-[#5278E8] font-semibold">AI Suggested</div>
                <div className="mt-1"><PriorityBadge priority={incident.ai_recommended_priority || "Unavailable"} /></div>
              </div>
              <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#20A477]/30">
                <div className="text-[#20A477] font-semibold">Admin Approved</div>
                <div className="mt-1"><PriorityBadge priority={incident.approved_priority || "Pending"} /></div>
              </div>
            </div>

            {/* Location */}
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2] text-xs space-y-1">
              <div className="font-bold text-[#172033] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#5278E8]" /> Location Assessment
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
                <div className="text-xs font-bold uppercase text-[#475569]">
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
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-[#5278E8]" />
                <h2 className="font-bold text-base text-[#172033]">
                  Gemini 6-Agent Intelligence Report
                </h2>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#5278E8] uppercase">
                  {ai?.status || "unavailable"}
                </span>
              </div>
              <button type="button" onClick={handleReanalyze} disabled={busy} className="rqv-btn-outline !py-1.5 !px-3 !text-xs">
                <RefreshCw className="w-3.5 h-3.5" /> Re-run AI
              </button>
            </div>

            {ai?.status !== "completed" ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <strong>AI Analysis Unavailable:</strong>{" "}
                {ai?.raw_error || "GEMINI_API_KEY is not configured. Human review required."}
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#EFF6FF]/60 border border-[#60A5FA]/30">
                  <div className="font-bold text-[#5278E8]">Executive Summary</div>
                  <p className="mt-1 text-[#172033]">{ai.summary}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2]">
                    <div className="font-bold text-[#172033]">Priority Rationale</div>
                    <p className="mt-1 text-[#475569]">{ai.priority_reason}</p>
                    {ai.confidence != null && (
                      <div className="mt-1.5 font-semibold text-[#5278E8]">
                        Model Confidence: {Math.round(ai.confidence * 100)}%
                      </div>
                    )}
                  </div>
                  <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2]">
                    <div className="font-bold text-[#172033]">Visible Hazards & Missing Info</div>
                    <div className="mt-1 text-[#475569]">
                      Hazards: {(ai.visible_hazards || []).join(", ") || "None specified"}
                    </div>
                    <div className="mt-1 text-amber-700">
                      Missing: {(ai.missing_information || []).join("; ") || "None"}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {ai?.deterministic_rules_triggered?.length > 0 && (
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2] text-xs">
                <div className="font-bold text-[#172033] mb-1">Deterministic Safety Rules Triggered:</div>
                <ul className="list-disc pl-4 space-y-0.5 text-[#475569]">
                  {ai.deterministic_rules_triggered.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Coordination Agent Recommended Responders */}
            {coord?.recommended_responders?.length > 0 && (
              <div className="p-4 rounded-xl bg-[#ECFDF5]/60 border border-[#20A477]/30 text-xs space-y-2">
                <div className="font-bold text-[#20A477]">
                  Coordination Agent Responder Suggestions (Requires Admin Approval)
                </div>
                {coord.recommended_responders.map((r) => (
                  <div key={r.responder_id} className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-[#E5EAF2]">
                    <div>
                      <span className="font-bold text-[#172033]">{r.unit_name}</span> ({r.specialization})
                      <div className="text-[11px] text-[#475569]">{r.match_reason}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedResponderId(String(r.responder_id))}
                      className="text-[11px] font-bold text-[#5278E8] hover:underline"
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
            <h2 className="font-bold text-sm text-[#172033]">Verification & Status History</h2>
            {incident.status_history?.map((h) => (
              <div key={h.id} className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2] flex justify-between text-xs">
                <div>
                  <span className="font-bold text-[#172033]">{h.new_status}</span>
                  {h.note && <span className="text-[#475569]"> — {h.note}</span>}
                </div>
                <span className="text-[11px] text-[#475569]">{new Date(h.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT: Admin Actions & Responder Assignment */}
        <div className="space-y-6">
          <div className="rqv-card p-5 space-y-4">
            <h2 className="font-bold text-base text-[#172033] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#5278E8]" /> Admin Verification
            </h2>

            <div>
              <label className="block text-xs font-bold text-[#172033] mb-1">
                Approved Priority
              </label>
              <select
                value={approvedPriority}
                onChange={(e) => setApprovedPriority(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E5EAF2] text-xs bg-white"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#172033] mb-1">
                Administrative Notes
              </label>
              <textarea
                rows={3}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Verification findings or dispatch notes..."
                className="w-full px-3 py-2 rounded-xl border border-[#E5EAF2] text-xs"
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

            <div className="pt-3 border-t border-[#E5EAF2] space-y-2">
              <input
                type="text"
                value={infoPrompt}
                onChange={(e) => setInfoPrompt(e.target.value)}
                placeholder="Question for citizen (Needs Info)..."
                className="w-full px-3 py-2 rounded-xl border border-[#E5EAF2] text-xs"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAction("request_info")}
                className="rqv-btn-outline w-full !py-2 !text-xs"
              >
                Request Additional Info
              </button>
            </div>

            <div className="pt-3 border-t border-[#E5EAF2] space-y-2">
              <input
                type="text"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Reason for rejection (required to reject)..."
                className="w-full px-3 py-2 rounded-xl border border-[#E5EAF2] text-xs"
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
            <h2 className="font-bold text-base text-[#172033] flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-[#20A477]" /> Approve Responder Assignment
            </h2>
            <p className="text-[11px] text-[#475569]">
              Incident must be verified first. Responders cannot self-assign.
            </p>
            <select
              value={selectedResponderId}
              onChange={(e) => setSelectedResponderId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E5EAF2] text-xs bg-white"
            >
              {responders.map((r) => (
                <option key={r.id} value={r.id} disabled={!r.is_verified}>
                  {r.unit_name} ({r.specialization}) — {r.availability_status}
                  {!r.is_verified ? " [Unverified]" : ""}
                </option>
              ))}
            </select>
            <textarea
              rows={2}
              value={assignInstructions}
              onChange={(e) => setAssignInstructions(e.target.value)}
              placeholder="Admin-approved operational instructions..."
              className="w-full px-3 py-2 rounded-xl border border-[#E5EAF2] text-xs"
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
