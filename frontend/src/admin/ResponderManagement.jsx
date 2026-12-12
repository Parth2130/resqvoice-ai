import { useEffect, useState } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { fetchResponders, verifyResponder } from "../services/incidentService";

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

  const handleVerify = async (id) => {
    await verifyResponder(id);
    await load();
  };

  return (
    <div className="rqv-card p-6 space-y-5">
      <div>
        <h1 className="font-display font-extrabold text-xl text-[#172033]">
          Field Responder Units
        </h1>
        <p className="text-xs text-[#475569]">
          Verify responder credentials before authorizing incident assignments.
        </p>
      </div>

      {loading ? (
        <p className="text-xs text-[#475569]">Loading responders...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {responders.map((r) => (
            <div key={r.id} className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E5EAF2] flex items-start justify-between gap-3">
              <div className="space-y-1 text-xs">
                <div className="font-bold text-sm text-[#172033]">{r.unit_name}</div>
                <div className="text-[#475569]">
                  Lead: {r.full_name} • Badge: <code>{r.badge_number}</code>
                </div>
                <div className="text-[#5278E8] font-semibold">{r.specialization}</div>
                <div className="text-[11px] text-[#475569]">
                  {r.station_name}, {r.city} • Status: <strong>{r.availability_status}</strong>
                </div>
              </div>
              <div>
                {r.is_verified ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#20A477]">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleVerify(r.id)}
                    className="rqv-btn-primary !py-1.5 !px-3 !text-xs"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" /> Verify Unit
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
