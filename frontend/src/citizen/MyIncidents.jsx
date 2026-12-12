import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, MapPin } from "lucide-react";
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl text-[#123B66]">My Emergency Reports</h1>
          <p className="text-xs text-[#718096]">
            Every submission persists in the database with real-time verification & status timeline.
          </p>
        </div>
        <Link to="/report" className="rqv-btn-danger !text-xs">
          + New Report
        </Link>
      </div>

      {loading ? (
        <div className="rqv-card p-6 text-xs text-[#718096]">Loading reports...</div>
      ) : items.length === 0 ? (
        <div className="rqv-card p-10 text-center text-xs text-[#718096]">
          No reports submitted yet.
        </div>
      ) : (
        <div className="rqv-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F4F8FC] border-b border-[#E2E8F0] text-[#718096] uppercase text-[10px]">
                  <th className="py-3 px-4">Incident ID</th>
                  <th className="py-3 px-4">Incident Type</th>
                  <th className="py-3 px-4">Submitted Date</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Current Status</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {items.map((inc) => (
                  <tr key={inc.id} className="hover:bg-[#F4F8FC]">
                    <td className="py-3 px-4 font-bold text-[#1E73BE] whitespace-nowrap">
                      {inc.incident_code}
                      {inc.is_demo && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#EBF4FC] text-[10px]">DEMO</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#123B66]">{inc.category}</td>
                    <td className="py-3 px-4 text-[#718096] whitespace-nowrap">
                      {new Date(inc.created_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-[#263445] max-w-[200px] truncate">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#1E73BE] shrink-0" />
                        {inc.location?.address_text ||
                          (inc.location?.latitude != null
                            ? `${inc.location.latitude}, ${inc.location.longitude}`
                            : "Not provided")}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <PriorityBadge
                        priority={inc.approved_priority || inc.ai_recommended_priority || inc.reporter_severity}
                      />
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={inc.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/citizen/incidents/${inc.id}`}
                        className="inline-flex items-center gap-1 font-bold text-[#1E73BE] hover:underline"
                      >
                        Details <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
