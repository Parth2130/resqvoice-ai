import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ClipboardCheck, Clock, ShieldAlert } from "lucide-react";
import {
  fetchMyResponderProfile,
  fetchResponderAssignments,
  updateMyAvailability,
} from "../services/incidentService";
import { PriorityBadge } from "../components/Cards/StatusBadge";

export default function ResponderDashboard() {
  const [profile, setProfile] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [rList, aList] = await Promise.all([
        fetchMyResponderProfile(),
        fetchResponderAssignments(),
      ]);
      setProfile(rList[0] || null);
      setAssignments(aList);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const changeAvailability = async (status) => {
    const updated = await updateMyAvailability(status);
    setProfile(updated);
  };

  const pending = assignments.filter((a) => a.status === "Pending");
  const active = assignments.filter((a) =>
    ["Accepted", "Responding", "On Scene"].includes(a.status)
  );
  const completed = assignments.filter((a) => a.status === "Resolved");

  return (
    <div className="space-y-6">
      <div className="rqv-card p-6 flex flex-wrap items-center justify-between gap-4 border-l-4 border-l-[#239B77]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display font-extrabold text-2xl text-[#123B66]">
              {profile?.unit_name || "Responder Operations Desk"}
            </h1>
            {profile?.is_verified ? (
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#239B77]">
                Verified Unit
              </span>
            ) : (
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FFF7ED] text-[#C2410C]">
                Pending Admin Verification
              </span>
            )}
          </div>
          <p className="text-xs text-[#718096] mt-1">
            {profile?.organization} • {profile?.specialization} • {profile?.station_name}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#718096]">Availability:</span>
          {["Available", "Busy", "Off Duty"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => changeAvailability(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                profile?.availability_status === st
                  ? "bg-[#1E73BE] text-white"
                  : "bg-[#F4F8FC] border border-[#E2E8F0] text-[#718096]"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {!profile?.is_verified && !loading && (
        <div className="p-4 rounded-2xl bg-[#FFF7ED] border border-[#FF9F43]/40 flex items-center gap-2.5 text-xs text-[#263445]">
          <ShieldAlert className="w-5 h-5 text-[#FF9F43] shrink-0" />
          <span>
            Your responder account is awaiting administrator verification before you can receive authorized incident assignments.
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Pending Acceptance", val: pending.length, icon: Clock, color: "text-[#FF9F43]" },
          { label: "Active Tasks", val: active.length, icon: ClipboardCheck, color: "text-[#1E73BE]" },
          { label: "Completed Tasks", val: completed.length, icon: CheckCircle2, color: "text-[#239B77]" },
          { label: "Total Assigned", val: assignments.length, icon: ClipboardCheck, color: "text-[#123B66]" },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rqv-card p-4">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-[#718096]">
                <span>{c.label}</span>
                <Icon className="w-4 h-4 text-[#1E73BE]" />
              </div>
              <div className={`text-3xl font-extrabold mt-2 ${c.color}`}>{c.val}</div>
            </div>
          );
        })}
      </div>

      <div className="rqv-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base text-[#123B66]">Assigned Incidents</h2>
          <Link to="/responder/new-assignments" className="text-xs font-bold text-[#1E73BE] hover:underline">
            Review New Assignments →
          </Link>
        </div>
        {assignments.length === 0 ? (
          <p className="text-xs text-[#718096] py-4">No assignments dispatched to your unit yet.</p>
        ) : (
          <div className="space-y-3">
            {assignments.slice(0, 6).map((a) => (
              <Link
                key={a.id}
                to={`/responder/assignments/${a.id}`}
                className="block p-4 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] hover:border-[#1E73BE]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#123B66]">
                      {a.incident_code} • {a.incident_category}
                    </div>
                    <div className="text-[11px] text-[#718096] mt-0.5">
                      {a.incident_address || "See incident coordinates"} • Instructions:{" "}
                      {a.admin_instructions || "Standard response"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={a.incident_priority} />
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EBF4FC] text-[#1E73BE]">
                      {a.status}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
