import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  createAssignment,
  fetchAdminIncidents,
  fetchAssignments,
  fetchResponders,
} from "../services/incidentService";
import { PriorityBadge } from "../components/Cards/StatusBadge";

export default function AssignmentManagement() {
  const [assignments, setAssignments] = useState([]);
  const [verifiedIncidents, setVerifiedIncidents] = useState([]);
  const [responders, setResponders] = useState([]);
  const [incidentId, setIncidentId] = useState("");
  const [responderId, setResponderId] = useState("");
  const [instructions, setInstructions] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = async () => {
    const [aList, vList, rList] = await Promise.all([
      fetchAssignments(),
      fetchAdminIncidents({ status: "Verified", page_size: 50 }),
      fetchResponders(),
    ]);
    setAssignments(aList);
    setVerifiedIncidents(vList.items || []);
    setResponders(rList.filter((r) => r.is_verified));
    if (vList.items?.length && !incidentId) setIncidentId(String(vList.items[0].id));
    if (rList.length && !responderId) {
      const firstVerified = rList.find((r) => r.is_verified);
      if (firstVerified) setResponderId(String(firstVerified.id));
    }
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleAssign = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      await createAssignment({
        incident_id: Number(incidentId),
        responder_id: Number(responderId),
        admin_instructions: instructions || "Proceed per command centre instructions.",
      });
      setInstructions("");
      setMsg("Assignment approved and responder notified.");
      await load();
    } catch (e2) {
      setErr(e2?.response?.data?.detail || "Failed to create assignment.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="rqv-card p-6 space-y-4">
        <h1 className="font-display font-extrabold text-xl text-[#172033]">
          Admin Responder Coordination & Dispatch Approval
        </h1>
        <p className="text-xs text-[#475569]">
          Human-approved assignment workflow. Responders receive live WebSocket
          notifications only after administrator approval.
        </p>

        {msg && <div className="p-3 rounded-xl bg-[#ECFDF5] text-xs text-[#20A477] font-semibold">{msg}</div>}
        {err && <div className="p-3 rounded-xl bg-[#FEF2F2] text-xs text-[#DC3545] font-semibold">{err}</div>}

        <form onSubmit={handleAssign} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs font-bold text-[#172033] mb-1">Verified Incident</label>
            <select
              value={incidentId}
              onChange={(e) => setIncidentId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E5EAF2] text-xs bg-white"
            >
              {verifiedIncidents.length === 0 ? (
                <option value="">No verified incidents waiting</option>
              ) : (
                verifiedIncidents.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.incident_code} — {i.category}
                  </option>
                ))
              )}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#172033] mb-1">Verified Responder</label>
            <select
              value={responderId}
              onChange={(e) => setResponderId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E5EAF2] text-xs bg-white"
            >
              {responders.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.unit_name} ({r.availability_status})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#172033] mb-1">Admin Instructions</label>
            <input
              type="text"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Dispatch instructions..."
              className="w-full px-3 py-2 rounded-xl border border-[#E5EAF2] text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={!incidentId || !responderId}
            className="rqv-btn-primary !py-2 !text-xs"
          >
            Approve Assignment
          </button>
        </form>
      </div>

      <div className="rqv-card p-6 space-y-4">
        <h2 className="font-bold text-base text-[#172033]">All Responder Assignments</h2>
        {assignments.length === 0 ? (
          <p className="text-xs text-[#475569]">No assignments created yet.</p>
        ) : (
          <div className="space-y-3">
            {assignments.map((a) => (
              <div
                key={a.id}
                className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2] flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[#172033]">
                    <Link to={`/admin/incidents/${a.incident_id}`} className="text-[#5278E8] hover:underline">
                      {a.incident_code}
                    </Link>{" "}
                    • {a.incident_category} → <span className="text-[#20A477]">{a.responder_unit}</span>
                  </div>
                  <div className="text-[11px] text-[#475569]">
                    Instructions: {a.admin_instructions || "None"}
                    {a.progress_note ? ` • Update: ${a.progress_note}` : ""}
                    {a.decline_reason ? ` • Declined: ${a.decline_reason}` : ""}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={a.incident_priority} />
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#5278E8]">
                    {a.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
