import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpDown, Search } from "lucide-react";
import { fetchAdminIncidents } from "../services/incidentService";
import { PriorityBadge, StatusBadge } from "../components/Cards/StatusBadge";

const STATUS_OPTIONS = [
  "",
  "SUBMITTED",
  "PENDING_AI_ANALYSIS",
  "PENDING_VERIFICATION",
  "NEEDS_CLARIFICATION",
  "VERIFIED",
  "ASSIGNED",
  "ACCEPTED",
  "RESPONDING",
  "ON_SCENE",
  "RESOLVED",
  "CLOSED",
  "REJECTED",
  "ASSIGNMENT_DECLINED",
  "CANCELLED",
];

export default function IncidentManagement() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ total: 0, items: [] });
  const [loading, setLoading] = useState(true);

  const pageSize = 10;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        page_size: pageSize,
        sort_by: sortBy,
        sort_dir: sortDir,
      };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      const res = await fetchAdminIncidents(params);
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, sortDir, search, statusFilter, priorityFilter]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortBy(col);
      setSortDir("desc");
    }
  };

  const totalPages = Math.max(1, Math.ceil((data.total || 0) / pageSize));

  return (
    <div className="rqv-card p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-xl text-[#123B66]">
            Incident Management Table
          </h1>
          <p className="text-xs text-[#718096]">
            Review, verify, prioritize, assign, and close emergency reports ({data.total} records).
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#718096] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search ID, category, description..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s || "all"} value={s}>
              {s ? `Status: ${s.replaceAll("_", " ")}` : "All Statuses"}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => {
            setPage(1);
            setPriorityFilter(e.target.value);
          }}
          className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white"
        >
          <option value="">All Priorities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
          <option value="Unassessed">Unassessed</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-[#F4F8FC] text-[#718096] uppercase text-[10px] font-bold border-b border-[#E2E8F0]">
            <tr>
              <th className="p-3 cursor-pointer" onClick={() => toggleSort("incident_code")}>
                <span className="inline-flex items-center gap-1">Incident ID <ArrowUpDown className="w-3 h-3" /></span>
              </th>
              <th className="p-3 cursor-pointer" onClick={() => toggleSort("category")}>
                <span className="inline-flex items-center gap-1">Incident Type <ArrowUpDown className="w-3 h-3" /></span>
              </th>
              <th className="p-3">Location</th>
              <th className="p-3 cursor-pointer" onClick={() => toggleSort("created_at")}>
                <span className="inline-flex items-center gap-1">Reported Time <ArrowUpDown className="w-3 h-3" /></span>
              </th>
              <th className="p-3">AI Priority</th>
              <th className="p-3">Verified Priority</th>
              <th className="p-3 cursor-pointer" onClick={() => toggleSort("status")}>
                <span className="inline-flex items-center gap-1">Status <ArrowUpDown className="w-3 h-3" /></span>
              </th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {loading ? (
              <tr>
                <td colSpan={8} className="p-6 text-center text-[#718096]">Loading incidents...</td>
              </tr>
            ) : data.items.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-6 text-center text-[#718096]">No matching incidents.</td>
              </tr>
            ) : (
              data.items.map((inc) => (
                <tr key={inc.id} className="hover:bg-[#F4F8FC]">
                  <td className="p-3 font-bold text-[#1E73BE] whitespace-nowrap">
                    {inc.incident_code}
                    {inc.is_demo && (
                      <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-[#EBF4FC] text-[#1E73BE]">
                        DEMO
                      </span>
                    )}
                  </td>
                  <td className="p-3 font-semibold text-[#123B66]">
                    {inc.category}
                    {inc.is_sos && <span className="ml-1 text-[10px] text-[#E63946] font-bold">[SOS]</span>}
                  </td>
                  <td className="p-3 text-[#718096] max-w-[180px] truncate">
                    {inc.location?.address_text ||
                      (inc.location?.latitude != null
                        ? `${inc.location.latitude}, ${inc.location.longitude}`
                        : "Missing")}
                  </td>
                  <td className="p-3 text-[#718096] whitespace-nowrap">
                    {new Date(inc.created_at).toLocaleString()}
                  </td>
                  <td className="p-3">
                    <PriorityBadge priority={inc.ai_recommended_priority || "Unassessed"} />
                  </td>
                  <td className="p-3">
                    <PriorityBadge priority={inc.approved_priority || "Pending"} />
                  </td>
                  <td className="p-3">
                    <StatusBadge status={inc.status} />
                  </td>
                  <td className="p-3 text-right">
                    <Link
                      to={`/admin/incidents/${inc.id}`}
                      className="rqv-btn-primary !py-1 !px-3 !text-[11px]"
                    >
                      Inspect
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs text-[#718096]">
        <span>
          Page {page} of {totalPages}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rqv-btn-outline !py-1.5 !px-3 !text-xs"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rqv-btn-outline !py-1.5 !px-3 !text-xs"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
