export function PriorityBadge({ priority }) {
  const styles = {
    Critical: "bg-[#FEF2F2] text-[#E63946] border-[#E63946]/30",
    High: "bg-[#FFF7ED] text-[#C2410C] border-[#FF9F43]/40",
    Medium: "bg-yellow-50 text-yellow-800 border-yellow-300",
    Low: "bg-[#ECFDF5] text-[#239B77] border-[#239B77]/30",
    Unassessed: "bg-[#F4F8FC] text-[#718096] border-[#E2E8F0]",
  };
  const label = priority || "Pending";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
        styles[label] || "bg-[#F4F8FC] text-[#718096] border-[#E2E8F0]"
      }`}
    >
      {label}
    </span>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    SUBMITTED: "bg-[#F4F8FC] text-[#263445] border-[#E2E8F0]",
    PENDING_AI_ANALYSIS: "bg-[#EBF4FC] text-[#1E73BE] border-[#1E73BE]/30",
    PENDING_VERIFICATION: "bg-[#FFF7ED] text-[#C2410C] border-[#FF9F43]/40",
    NEEDS_CLARIFICATION: "bg-orange-50 text-orange-800 border-orange-300",
    VERIFIED: "bg-[#EBF4FC] text-[#1E73BE] border-[#1E73BE]/40",
    ASSIGNED: "bg-[#EEF2FF] text-[#123B66] border-[#1E73BE]/30",
    ACCEPTED: "bg-sky-50 text-sky-800 border-sky-200",
    RESPONDING: "bg-blue-50 text-blue-800 border-blue-200",
    ON_SCENE: "bg-indigo-50 text-indigo-800 border-indigo-200",
    RESOLVED: "bg-[#ECFDF5] text-[#239B77] border-[#239B77]/30",
    CLOSED: "bg-slate-100 text-[#123B66] border-slate-300",
    REJECTED: "bg-[#FEF2F2] text-[#E63946] border-[#E63946]/30",
    ASSIGNMENT_DECLINED: "bg-rose-50 text-rose-700 border-rose-200",
    CANCELLED: "bg-slate-100 text-[#718096] border-[#E2E8F0]",
  };
  const label = (status || "").replaceAll("_", " ");
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
        styles[status] || "bg-[#F4F8FC] text-[#718096] border-[#E2E8F0]"
      }`}
    >
      {label}
    </span>
  );
}
