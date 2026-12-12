import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MapPin } from "lucide-react";
import { fetchAssignments, fetchIncidentById } from "../services/incidentService";
import { PriorityBadge, StatusBadge } from "../components/Cards/StatusBadge";

export default function AssignmentDetails() {
  const { id } = useParams();
  const [assignment, setAssignment] = useState(null);
  const [incident, setIncident] = useState(null);

  useEffect(() => {
    fetchAssignments().then((list) => {
      const found = list.find((a) => String(a.id) === String(id));
      setAssignment(found || null);
      if (found) {
        fetchIncidentById(found.incident_id).then(setIncident).catch(() => {});
      }
    });
  }, [id]);

  if (!assignment) return <div className="rqv-card p-6 text-xs">Loading assignment details...</div>;

  return (
    <div className="space-y-5">
      <Link to="/responder/assignments" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5278E8] hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to My Assignments
      </Link>

      <div className="rqv-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5EAF2]">
          <div>
            <div className="text-xs font-extrabold text-[#5278E8]">{assignment.incident_code}</div>
            <h1 className="font-display font-extrabold text-xl text-[#172033]">
              {assignment.incident_category}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <PriorityBadge priority={assignment.incident_priority} />
            <StatusBadge status={incident?.status || assignment.status} />
          </div>
        </div>

        <p className="text-sm text-[#172033]">{assignment.incident_description}</p>

        <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2] text-xs space-y-1">
          <div className="font-bold text-[#172033] flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#5278E8]" /> Location & Contact
          </div>
          <div>Address: {assignment.incident_address || "Not specified"}</div>
          {assignment.incident_latitude != null && (
            <div>Coordinates: {assignment.incident_latitude}, {assignment.incident_longitude}</div>
          )}
          {incident?.contact_phone && <div>Reporter Contact: {incident.contact_phone}</div>}
        </div>

        <div className="p-4 rounded-xl bg-[#EFF6FF]/70 border border-[#60A5FA]/30 text-xs">
          <div className="font-bold text-[#5278E8]">Command Centre Instructions</div>
          <p className="mt-1 text-[#172033]">
            {assignment.admin_instructions || "Proceed per standard SOP."}
          </p>
        </div>
      </div>
    </div>
  );
}
