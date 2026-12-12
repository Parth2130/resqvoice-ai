export function PriorityBadge({ priority }) {
  const styles = {
    Critical: "bg-[#FEF2F2] text-[#DC3545] border-[#DC3545]/30",
    High: "bg-amber-50 text-amber-700 border-amber-200",
    Medium: "bg-[#EFF6FF] text-[#5278E8] border-[#60A5FA]/40",
    Low: "bg-[#ECFDF5] text-[#20A477] border-[#20A477]/30",
  };
  const label = priority || "Pending";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
        styles[label] || "bg-[#F8FAFC] text-[#475569] border-[#E5EAF2]"
      }`}
    >
      {label}
    </span>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    "Pending Verification": "bg-amber-50 text-amber-700 border-amber-200",
    "Needs Info": "bg-orange-50 text-orange-700 border-orange-200",
    Verified: "bg-[#EFF6FF] text-[#5278E8] border-[#60A5FA]/40",
    Assigned: "bg-[#EEF2FF] text-[#5278E8] border-[#5278E8]/30",
    "En Route": "bg-sky-50 text-sky-700 border-sky-200",
    "On Scene": "bg-indigo-50 text-indigo-700 border-indigo-200",
    Resolved: "bg-[#ECFDF5] text-[#20A477] border-[#20A477]/30",
    Rejected: "bg-[#FEF2F2] text-[#DC3545] border-[#DC3545]/30",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
        styles[status] || "bg-[#F8FAFC] text-[#475569] border-[#E5EAF2]"
      }`}
    >
      {status}
    </span>
  );
}
