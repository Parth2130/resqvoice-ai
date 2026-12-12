import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MapPin } from "lucide-react";
import { fetchIncidentById } from "../services/incidentService";
import { PriorityBadge, StatusBadge } from "../components/Cards/StatusBadge";

export default function IncidentTracking() {
  const { id } = useParams();
  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchIncidentById(id)
      .then(setIncident)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="rqv-card p-6 text-xs">Loading incident timeline...</div>;
  if (!incident) return <div className="rqv-card p-6 text-xs text-[#E92335]">Incident not found.</div>;

  return (
    <div className="space-y-5">
      <Link to="/citizen/incidents" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5278E8] hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to My Incidents
      </Link>

      <div className="rqv-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5EAF2]">
          <div>
            <div className="text-xs font-extrabold text-[#5278E8]">{incident.incident_code}</div>
            <h1 className="font-display font-extrabold text-xl text-[#172033]">{incident.title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <PriorityBadge priority={incident.approved_priority || incident.ai_recommended_priority || incident.reporter_severity} />
            <StatusBadge status={incident.status} />
          </div>
        </div>

        <p className="text-sm text-[#172033] leading-relaxed">{incident.description}</p>

        {incident.location?.address_text && (
          <div className="flex items-center gap-2 text-xs text-[#475569]">
            <MapPin className="w-4 h-4 text-[#5278E8]" />
            <span>{incident.location.address_text}</span>
            {incident.location.latitude != null && (
              <span>
                ({incident.location.latitude}, {incident.location.longitude})
              </span>
            )}
          </div>
        )}

        {incident.ai_analysis && (
          <div className="p-4 rounded-xl bg-[#EFF6FF]/60 border border-[#60A5FA]/30 text-xs space-y-1.5">
            <div className="font-bold text-[#5278E8]">
              AI Analysis Summary ({incident.ai_analysis.status})
            </div>
            <p className="text-[#172033]">
              {incident.ai_analysis.summary || incident.ai_analysis.raw_error || "No summary available."}
            </p>
          </div>
        )}

        <div className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
            Verification & Response Timeline
          </h2>
          {incident.status_history?.map((h) => (
            <div key={h.id} className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2] flex flex-wrap justify-between gap-2 text-xs">
              <div>
                <span className="font-bold text-[#172033]">{h.new_status}</span>
                {h.note && <span className="text-[#475569]"> — {h.note}</span>}
              </div>
              <span className="text-[11px] text-[#475569]">
                {new Date(h.created_at).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
