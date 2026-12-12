import { useEffect, useState } from "react";
import { fetchAuditLogs } from "../services/incidentService";

export default function AuditLogs() {
  const [data, setData] = useState({ total: 0, items: [] });
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchAuditLogs({ page, page_size: 20 }).then(setData).catch(() => {});
  }, [page]);

  const totalPages = Math.max(1, Math.ceil((data.total || 0) / 20));

  return (
    <div className="rqv-card p-6 space-y-4">
      <div>
        <h1 className="font-display font-extrabold text-xl text-[#172033]">
          System Audit Logs
        </h1>
        <p className="text-xs text-[#475569]">
          Immutable accountability trail of verifications, priority changes, assignments, and field updates.
        </p>
      </div>

      <div className="overflow-x-auto border border-[#E5EAF2] rounded-xl">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-[#F8FAFC] border-b border-[#E5EAF2] text-[10px] uppercase text-[#475569]">
            <tr>
              <th className="p-3">Time</th>
              <th className="p-3">Actor</th>
              <th className="p-3">Role</th>
              <th className="p-3">Action</th>
              <th className="p-3">Target</th>
              <th className="p-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5EAF2]">
            {data.items.map((log) => (
              <tr key={log.id} className="hover:bg-[#F8FAFC]">
                <td className="p-3 whitespace-nowrap text-[#475569]">
                  {new Date(log.created_at).toLocaleString()}
                </td>
                <td className="p-3 font-medium text-[#172033]">{log.actor_email}</td>
                <td className="p-3 font-bold text-[#5278E8]">{log.actor_role || "SYSTEM"}</td>
                <td className="p-3 font-bold text-[#172033]">{log.action}</td>
                <td className="p-3 text-[#475569]">{log.target_type}:{log.target_id}</td>
                <td className="p-3 text-[11px] text-[#475569] max-w-xs truncate">
                  {JSON.stringify(log.details)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs text-[#475569]">
        <span>Page {page} of {totalPages}</span>
        <div className="flex gap-2">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rqv-btn-outline !py-1.5 !px-3 !text-xs">Previous</button>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rqv-btn-outline !py-1.5 !px-3 !text-xs">Next</button>
        </div>
      </div>
    </div>
  );
}
