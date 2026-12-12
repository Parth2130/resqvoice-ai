import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchAssignments, updateAssignmentStatus } from "../services/incidentService";
import { PriorityBadge } from "../components/Cards/StatusBadge";

const TABS = ["All", "Available / Pending", "My Active", "Completed", "Declined"];

export default function MyAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [tab, setTab] = useState("All");
  const [noteById, setNoteById] = useState({});
  const [declineReasonById, setDeclineReasonById] = useState({});
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const load = () => fetchAssignments().then(setAssignments);

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const updateStatus = async (id, status) => {
    setErr("");
    setMsg("");
    try {
      await updateAssignmentStatus(id, {
        status,
        progress_note: noteById[id] || null,
        decline_reason: status === "Declined" ? declineReasonById[id] || "Unit unavailable" : null,
      });
      setMsg(`Assignment #${id} updated to '${status}'.`);
      await load();
    } catch (e) {
      setErr(e?.response?.data?.detail || "Could not update assignment status.");
    }
  };

  const filtered = assignments.filter((a) => {
    if (tab === "Available / Pending") return a.status === "Pending";
    if (tab === "My Active") return ["Accepted", "Acknowledged", "En Route", "On Scene"].includes(a.status);
    if (tab === "Completed") return a.status === "Resolved";
    if (tab === "Declined") return a.status === "Declined";
    return true;
  });

  return (
    <div className="rqv-card p-6 space-y-5">
      <div>
        <h1 className="font-display font-extrabold text-xl text-[#172033]">
          Authorized Assignments
        </h1>
        <p className="text-xs text-[#475569]">
          Accept, acknowledge, and report field progress for administrator-approved assignments.
        </p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-[#ECFDF5] text-xs text-[#20A477] font-semibold">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-[#FEF2F2] text-xs text-[#DC3545] font-semibold">{err}</div>}

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
              tab === t
                ? "bg-[#5278E8] text-white"
                : "bg-[#F8FAFC] border border-[#E5EAF2] text-[#475569]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="text-xs text-[#475569] py-6">No assignments in this category.</p>
      ) : (
        <div className="space-y-4">
          {filtered.map((a) => (
            <div key={a.id} className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#E5EAF2] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-extrabold text-[#172033]">
                    {a.incident_code} — {a.incident_category}
                  </div>
                  <div className="text-xs text-[#475569] mt-0.5">
                    Assigned: {new Date(a.assigned_at).toLocaleString()} •{" "}
                    {a.incident_address || `${a.incident_latitude ?? "?"}, ${a.incident_longitude ?? "?"}`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={a.incident_priority} />
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#5278E8]">
                    {a.status}
                  </span>
                </div>
              </div>

              <p className="text-xs text-[#172033] bg-white p-3 rounded-xl border border-[#E5EAF2]">
                {a.incident_description}
              </p>

              {a.admin_instructions && (
                <div className="text-xs text-[#5278E8] font-medium">
                  Admin Instructions: {a.admin_instructions}
                </div>
              )}

              {a.status !== "Resolved" && a.status !== "Declined" && (
                <div className="space-y-2.5 pt-2 border-t border-[#E5EAF2]">
                  <input
                    type="text"
                    placeholder="Field progress note (optional)..."
                    value={noteById[a.id] || ""}
                    onChange={(e) => setNoteById({ ...noteById, [a.id]: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white text-xs"
                  />
                  <div className="flex flex-wrap gap-2">
                    {a.status === "Pending" && (
                      <>
                        <button type="button" onClick={() => updateStatus(a.id, "Accepted")} className="rqv-btn-primary !py-1.5 !px-3 !text-xs">
                          Accept Assignment
                        </button>
                        <button type="button" onClick={() => updateStatus(a.id, "Acknowledged")} className="rqv-btn-outline !py-1.5 !px-3 !text-xs">
                          Acknowledge
                        </button>
                        <input
                          type="text"
                          placeholder="Reason if unable to respond..."
                          value={declineReasonById[a.id] || ""}
                          onChange={(e) => setDeclineReasonById({ ...declineReasonById, [a.id]: e.target.value })}
                          className="px-3 py-1.5 rounded-xl border border-[#E5EAF2] bg-white text-xs"
                        />
                        <button type="button" onClick={() => updateStatus(a.id, "Declined")} className="rqv-btn-danger !py-1.5 !px-3 !text-xs">
                          Report Inability to Respond
                        </button>
                      </>
                    )}
                    {["Accepted", "Acknowledged"].includes(a.status) && (
                      <button type="button" onClick={() => updateStatus(a.id, "En Route")} className="rqv-btn-primary !py-1.5 !px-3 !text-xs">
                        Mark En Route
                      </button>
                    )}
                    {["Accepted", "Acknowledged", "En Route"].includes(a.status) && (
                      <button type="button" onClick={() => updateStatus(a.id, "On Scene")} className="rqv-btn-primary !py-1.5 !px-3 !text-xs">
                        Mark On Scene
                      </button>
                    )}
                    {["Accepted", "Acknowledged", "En Route", "On Scene"].includes(a.status) && (
                      <button type="button" onClick={() => updateStatus(a.id, "Resolved")} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#20A477] text-white text-xs font-bold hover:bg-[#198C64]">
                        Mark Resolved
                      </button>
                    )}
                    <Link to={`/responder/assignments/${a.id}`} className="rqv-btn-outline !py-1.5 !px-3 !text-xs ml-auto">
                      Details
                    </Link>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
