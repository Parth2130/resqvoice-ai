import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchResponderAssignments, updateAssignmentStatus } from "../services/incidentService";
import { PriorityBadge } from "../components/Cards/StatusBadge";

const TABS = ["All", "New", "Active", "Completed", "Declined"];

export default function MyAssignments({ defaultTab = "All" }) {
  const [assignments, setAssignments] = useState([]);
  const [tab, setTab] = useState(defaultTab);
  const [noteById, setNoteById] = useState({});
  const [declineReasonById, setDeclineReasonById] = useState({});
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  const load = () => fetchResponderAssignments().then(setAssignments);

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
    if (tab === "New") return a.status === "Pending";
    if (tab === "Active") return ["Accepted", "Responding", "On Scene"].includes(a.status);
    if (tab === "Completed") return a.status === "Resolved";
    if (tab === "Declined") return a.status === "Declined";
    return true;
  });

  return (
    <div className="rqv-card p-6 space-y-5">
      <div>
        <h1 className="font-display font-extrabold text-xl text-[#123B66]">
          {tab === "New"
            ? "New Assignments (Pending Acceptance)"
            : tab === "Active"
            ? "Active Incidents"
            : tab === "Completed"
            ? "Completed Tasks"
            : "Authorized Assignments"}
        </h1>
        <p className="text-xs text-[#718096]">
          Accept or decline authorized assignments and update real-time field progress.
        </p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-[#ECFDF5] text-xs text-[#239B77] font-semibold">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-[#FEF2F2] text-xs text-[#E63946] font-semibold">{err}</div>}

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
              tab === t
                ? "bg-[#1E73BE] text-white"
                : "bg-[#F4F8FC] border border-[#E2E8F0] text-[#718096]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="text-xs text-[#718096] py-6">No assignments in this category.</p>
      ) : (
        <div className="space-y-4">
          {filtered.map((a) => (
            <div key={a.id} className="p-5 rounded-2xl bg-[#F4F8FC] border border-[#E2E8F0] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-extrabold text-[#123B66]">
                    {a.incident_code} — {a.incident_category}
                  </div>
                  <div className="text-xs text-[#718096] mt-0.5">
                    Assigned: {new Date(a.assigned_at).toLocaleString()} •{" "}
                    {a.incident_address || `${a.incident_latitude ?? "?"}, ${a.incident_longitude ?? "?"}`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={a.incident_priority} />
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#EBF4FC] text-[#1E73BE]">
                    {a.status}
                  </span>
                </div>
              </div>

              <div className="text-xs text-[#263445] bg-white p-3 rounded-xl border border-[#E2E8F0]">
                <strong>Admin Instructions:</strong> {a.admin_instructions || "Proceed per standard protocol."}
              </div>

              {a.status !== "Resolved" && a.status !== "Declined" && a.status !== "Cancelled" && (
                <div className="space-y-2.5 pt-1">
                  <input
                    type="text"
                    placeholder="Add progress note or field update..."
                    value={noteById[a.id] || ""}
                    onChange={(e) => setNoteById({ ...noteById, [a.id]: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white"
                  />

                  <div className="flex flex-wrap gap-2">
                    {a.status === "Pending" && (
                      <>
                        <button
                          type="button"
                          onClick={() => updateStatus(a.id, "Accepted")}
                          className="rqv-btn-primary !py-1.5 !px-3.5 !text-xs"
                        >
                          Accept Assignment
                        </button>
                        <input
                          type="text"
                          placeholder="Reason if rejecting..."
                          value={declineReasonById[a.id] || ""}
                          onChange={(e) =>
                            setDeclineReasonById({ ...declineReasonById, [a.id]: e.target.value })
                          }
                          className="px-3 py-1.5 rounded-xl border border-[#E2E8F0] text-xs bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => updateStatus(a.id, "Declined")}
                          className="rqv-btn-danger !py-1.5 !px-3.5 !text-xs"
                        >
                          Reject Assignment
                        </button>
                      </>
                    )}
                    {a.status === "Accepted" && (
                      <button
                        type="button"
                        onClick={() => updateStatus(a.id, "Responding")}
                        className="rqv-btn-primary !py-1.5 !px-3.5 !text-xs"
                      >
                        Mark as Responding
                      </button>
                    )}
                    {["Accepted", "Responding"].includes(a.status) && (
                      <button
                        type="button"
                        onClick={() => updateStatus(a.id, "On Scene")}
                        className="rqv-btn-outline !py-1.5 !px-3.5 !text-xs"
                      >
                        Mark as On Scene
                      </button>
                    )}
                    {["Responding", "On Scene"].includes(a.status) && (
                      <button
                        type="button"
                        onClick={() => updateStatus(a.id, "Resolved")}
                        className="px-3.5 py-1.5 rounded-xl bg-[#239B77] text-white font-bold text-xs"
                      >
                        Mark as Resolved
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="pt-1">
                <Link to={`/responder/assignments/${a.id}`} className="text-xs font-bold text-[#1E73BE] hover:underline">
                  View Map, Resources & Full Details →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
