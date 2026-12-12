import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MapPin, Phone } from "lucide-react";
import {
  fetchIncidentById,
  fetchResponderAssignments,
  updateAssignmentStatus,
} from "../services/incidentService";
import { fetchResources } from "../services/mapService";
import { PriorityBadge, StatusBadge } from "../components/Cards/StatusBadge";
import DisasterLeafletMap from "../components/Maps/DisasterLeafletMap";

export default function AssignmentDetails() {
  const { id } = useParams();
  const [assignment, setAssignment] = useState(null);
  const [incident, setIncident] = useState(null);
  const [resources, setResources] = useState([]);
  const [note, setNote] = useState("");
  const [declineReason, setDeclineReason] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const list = await fetchResponderAssignments();
    const found = list.find((a) => String(a.id) === String(id));
    setAssignment(found || null);
    if (found) {
      const [inc, resList] = await Promise.all([
        fetchIncidentById(found.incident_id).catch(() => null),
        fetchResources(
          found.incident_latitude != null && found.incident_longitude != null
            ? { lat: found.incident_latitude, lon: found.incident_longitude }
            : {}
        ).catch(() => []),
      ]);
      setIncident(inc);
      setResources((resList || []).slice(0, 5));
    }
  }, [id]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  const handleStatus = async (status) => {
    setErr("");
    setMsg("");
    try {
      await updateAssignmentStatus(id, {
        status,
        progress_note: note || null,
        decline_reason: status === "Declined" ? declineReason || "Unable to respond" : null,
      });
      setNote("");
      setMsg(`Updated assignment status to ${status}.`);
      await load();
    } catch (e) {
      setErr(e?.response?.data?.detail || "Update failed.");
    }
  };

  if (!assignment) return <div className="rqv-card p-6 text-xs">Loading assignment details...</div>;

  return (
    <div className="space-y-5">
      <Link to="/responder/new-assignments" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E73BE] hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Assignments
      </Link>

      {msg && <div className="p-3 rounded-xl bg-[#ECFDF5] text-xs text-[#239B77] font-semibold">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-[#FEF2F2] text-xs text-[#E63946] font-semibold">{err}</div>}

      <div className="rqv-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
          <div>
            <div className="text-xs font-extrabold text-[#1E73BE]">{assignment.incident_code}</div>
            <h1 className="font-display font-extrabold text-xl text-[#123B66]">
              {assignment.incident_category}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <PriorityBadge priority={assignment.incident_priority} />
            <StatusBadge status={incident?.status || assignment.status} />
          </div>
        </div>

        <p className="text-sm text-[#263445] bg-[#F4F8FC] p-4 rounded-xl border border-[#E2E8F0]">
          {assignment.incident_description}
        </p>

        <div className="p-4 rounded-xl bg-[#EBF4FC] border border-[#1E73BE]/30 text-xs">
          <div className="font-bold text-[#1E73BE]">Command Centre Instructions</div>
          <p className="mt-1 text-[#263445]">
            {assignment.admin_instructions || "Proceed per standard SOP."}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] text-xs space-y-1">
          <div className="font-bold text-[#123B66] flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#1E73BE]" /> Incident Location
          </div>
          <div>Address: {assignment.incident_address || "Not specified"}</div>
          {assignment.incident_latitude != null && (
            <div>Coordinates: {assignment.incident_latitude}, {assignment.incident_longitude}</div>
          )}
        </div>

        {assignment.incident_latitude != null && assignment.incident_longitude != null && (
          <DisasterLeafletMap
            incidents={[
              {
                id: assignment.incident_id,
                incident_code: assignment.incident_code,
                category: assignment.incident_category,
                status: incident?.status || assignment.status,
                approved_priority: assignment.incident_priority,
                latitude: assignment.incident_latitude,
                longitude: assignment.incident_longitude,
                address_text: assignment.incident_address,
              },
            ]}
            resources={resources}
            center={[assignment.incident_latitude, assignment.incident_longitude]}
            zoom={13}
            heightClass="h-[260px]"
          />
        )}

        {/* Relevant Verified Resources */}
        {resources.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase text-[#718096]">
              Nearby Verified Resources
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {resources.map((r) => (
                <div key={r.id} className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
                  <div className="font-bold text-[#123B66]">{r.name} ({r.category})</div>
                  <div className="text-[11px] text-[#718096]">{r.address}</div>
                  <div className="text-[11px] text-[#239B77] font-semibold mt-1 flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {r.contact_phone}
                    {r.distance_km != null && ` • ${r.distance_km} km`}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Responder Actions */}
        {assignment.status !== "Resolved" && assignment.status !== "Declined" && assignment.status !== "Cancelled" && (
          <div className="pt-4 border-t border-[#E2E8F0] space-y-3">
            <div className="text-xs font-bold text-[#123B66]">Update Field Progress</div>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add field status notes or arrival updates..."
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
            />
            <div className="flex flex-wrap gap-2">
              {assignment.status === "Pending" && (
                <>
                  <button type="button" onClick={() => handleStatus("Accepted")} className="rqv-btn-primary !py-2 !px-4 !text-xs">
                    Accept Assignment
                  </button>
                  <input
                    type="text"
                    value={declineReason}
                    onChange={(e) => setDeclineReason(e.target.value)}
                    placeholder="Reason for rejecting..."
                    className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
                  />
                  <button type="button" onClick={() => handleStatus("Declined")} className="rqv-btn-danger !py-2 !px-4 !text-xs">
                    Reject Assignment
                  </button>
                </>
              )}
              {assignment.status === "Accepted" && (
                <button type="button" onClick={() => handleStatus("Responding")} className="rqv-btn-primary !py-2 !px-4 !text-xs">
                  Mark as Responding
                </button>
              )}
              {["Accepted", "Responding"].includes(assignment.status) && (
                <button type="button" onClick={() => handleStatus("On Scene")} className="rqv-btn-outline !py-2 !px-4 !text-xs">
                  Mark as On Scene
                </button>
              )}
              {["Responding", "On Scene"].includes(assignment.status) && (
                <button
                  type="button"
                  onClick={() => handleStatus("Resolved")}
                  className="px-4 py-2 rounded-xl bg-[#239B77] text-white font-bold text-xs"
                >
                  Mark as Resolved
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
