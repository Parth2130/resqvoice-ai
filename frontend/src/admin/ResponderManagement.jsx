import { useEffect, useState } from "react";
import { CheckCircle2, Power, ShieldAlert } from "lucide-react";
import {
  fetchResponders,
  toggleResponderActive,
  verifyResponder,
} from "../services/incidentService";

export default function ResponderManagement() {
  const [responders, setResponders] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setResponders(await fetchResponders());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleVerify = async (id, nextState) => {
    await verifyResponder(id, nextState);
    await load();
  };

  const handleToggleActive = async (id, nextActive) => {
    await toggleResponderActive(id, nextActive);
    await load();
  };

  return (
    <div className="rqv-card p-6 space-y-5">
      <div>
        <h1 className="font-display font-extrabold text-xl text-[#123B66]">
          Responder Management
        </h1>
        <p className="text-xs text-[#718096]">
          Verify responder credentials, activate or deactivate accounts, and review assignment load.
        </p>
      </div>

      {loading ? (
        <p className="text-xs text-[#718096]">Loading responders...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {responders.map((r) => (
            <div key={r.id} className="p-4 rounded-2xl bg-[#F4F8FC] border border-[#E2E8F0] space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 text-xs">
                  <div className="font-bold text-sm text-[#123B66]">{r.unit_name}</div>
                  <div className="text-[#718096]">
                    Org: <strong>{r.organization}</strong> • ID: <code>{r.badge_number}</code>
                  </div>
                  <div className="text-[#263445]">
                    Lead: {r.full_name} ({r.email})
                  </div>
                  <div className="text-[#1E73BE] font-semibold">{r.specialization}</div>
                  <div className="text-[11px] text-[#718096]">
                    {r.station_name}, {r.city} • Availability: <strong>{r.availability_status}</strong>
                  </div>
                  <div className="text-[11px] text-[#263445]">
                    Active Tasks: <strong>{r.active_assignments_count}</strong> • Completed:{" "}
                    <strong>{r.completed_assignments_count}</strong>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  {r.is_verified ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#239B77]">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FFF7ED] text-[#C2410C]">
                      Pending Verification
                    </span>
                  )}
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      r.is_active ? "bg-[#EBF4FC] text-[#1E73BE]" : "bg-[#FEF2F2] text-[#E63946]"
                    }`}
                  >
                    {r.is_active ? "Active" : "Deactivated"}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E2E8F0]">
                {!r.is_verified ? (
                  <button
                    type="button"
                    onClick={() => handleVerify(r.id, true)}
                    className="rqv-btn-primary !py-1.5 !px-3 !text-xs"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" /> Verify Account
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleVerify(r.id, false)}
                    className="rqv-btn-outline !py-1.5 !px-3 !text-xs"
                  >
                    Revoke Verification
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleToggleActive(r.id, !r.is_active)}
                  className="rqv-btn-outline !py-1.5 !px-3 !text-xs"
                >
                  <Power className="w-3.5 h-3.5" /> {r.is_active ? "Deactivate" : "Activate"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
