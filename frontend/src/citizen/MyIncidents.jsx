import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchMyIncidents } from "../services/incidentService";
import { PriorityBadge, StatusBadge } from "../components/Cards/StatusBadge";

export default function MyIncidents() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyIncidents()
      .then((res) => setItems(res.items || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="rqv-card p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-extrabold text-xl text-[#172033]">
            My Reported Incidents
          </h1>
          <p className="text-xs text-[#475569]">
            Live status from Command Centre verification and responder updates.
          </p>
        </div>
        <Link to="/report" className="rqv-btn-primary !text-xs">
          + New Report
        </Link>
      </div>

      {loading ? (
        <p className="text-xs text-[#475569] py-6">Loading incidents...</p>
      ) : items.length === 0 ? (
        <p className="text-xs text-[#475569] py-6">No incidents reported yet.</p>
      ) : (
        <div className="space-y-3">
          {items.map((inc) => (
            <div
              key={inc.id}
              className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E5EAF2] flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1 max-w-xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-extrabold text-[#5278E8]">
                    {inc.incident_code}
                  </span>
                  <span className="text-xs font-bold text-[#172033]">
                    {inc.category}
                  </span>
                  {inc.is_sos && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#E92335]">
                      SOS
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#475569] line-clamp-2">{inc.description}</p>
                <div className="text-[11px] text-[#475569]">
                  Reported: {new Date(inc.created_at).toLocaleString()} • User Severity:{" "}
                  <strong>{inc.reporter_severity}</strong>
                  {inc.approved_priority ? ` • Approved Priority: ${inc.approved_priority}` : ""}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <PriorityBadge priority={inc.approved_priority || inc.ai_recommended_priority || inc.reporter_severity} />
                <StatusBadge status={inc.status} />
                <Link
                  to={`/citizen/incidents/${inc.id}`}
                  className="rqv-btn-outline !py-1.5 !px-3 !text-xs"
                >
                  Track
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
