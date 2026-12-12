import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { createResource, fetchResources } from "../services/mapService";

export default function ResourceManagement() {
  const [resources, setResources] = useState([]);
  const [form, setForm] = useState({
    name: "",
    category: "Hospital",
    address: "",
    city: "Pune",
    state: "Maharashtra",
    latitude: "18.5204",
    longitude: "73.8567",
    contact_phone: "",
    description: "",
    source_name: "State Disaster Management Directory",
    verification_status: "Verified",
  });
  const [msg, setMsg] = useState("");

  const load = () => fetchResources({}).then(setResources);
  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg("");
    await createResource({
      ...form,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      is_demo: false,
    });
    setMsg("Verified resource added to directory.");
    setForm((f) => ({ ...f, name: "", address: "", contact_phone: "", description: "" }));
    load();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="rqv-card p-6 space-y-4">
        <h1 className="font-display font-extrabold text-xl text-[#172033]">
          Add Verified Emergency Resource
        </h1>
        {msg && <div className="p-3 rounded-xl bg-[#ECFDF5] text-xs text-[#20A477] font-semibold">{msg}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <input required placeholder="Facility Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E5EAF2]" />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white">
            {["Ambulance", "Hospital", "Fire Station", "Police Station", "Relief Centre", "Rescue Team", "Shelter"].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input required placeholder="Contact Phone" value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E5EAF2]" />
          <input required placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E5EAF2] sm:col-span-2" />
          <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E5EAF2]" />
          <input required type="number" step="any" placeholder="Latitude" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E5EAF2]" />
          <input required type="number" step="any" placeholder="Longitude" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E5EAF2]" />
          <input required placeholder="Source Name (e.g. PMC Directory)" value={form.source_name} onChange={(e) => setForm({ ...form, source_name: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E5EAF2]" />
        </div>
        <button type="submit" className="rqv-btn-primary !text-xs">
          <Plus className="w-4 h-4" /> Add Verified Resource
        </button>
      </form>

      <div className="rqv-card p-6 space-y-3">
        <h2 className="font-bold text-base text-[#172033]">Registered Resources ({resources.length})</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {resources.map((r) => (
            <div key={r.id} className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2]">
              <div className="font-bold text-[#172033]">{r.name} <span className="text-[#5278E8]">({r.category})</span></div>
              <div className="text-[#475569] mt-0.5">{r.address}, {r.city}</div>
              <div className="text-[#20A477] font-semibold mt-1">
                {r.contact_phone} • Source: {r.source_name}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
