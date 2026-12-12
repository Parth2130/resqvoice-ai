import { useEffect, useState } from "react";
import { Edit2, Plus, Trash2 } from "lucide-react";
import {
  createResource,
  deleteResource,
  fetchResources,
  updateResource,
  updateResourceAvailability,
} from "../services/mapService";
import DisasterLeafletMap from "../components/Maps/DisasterLeafletMap";

const RESOURCE_CATEGORIES = [
  "Hospitals",
  "Fire Stations",
  "Police Stations",
  "Ambulance Services",
  "Emergency Shelters",
  "Disaster Relief Centres",
];

const INITIAL_FORM = {
  name: "",
  category: "Hospitals",
  address: "",
  city: "Pune",
  state: "Maharashtra",
  latitude: "18.5204",
  longitude: "73.8567",
  contact_phone: "",
  description: "",
  source_name: "State Disaster Management Directory",
  verification_status: "Verified",
  availability_status: "Unknown",
};

export default function ResourceManagement() {
  const [resources, setResources] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = () => fetchResources({}).then(setResources);
  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      const payload = {
        ...form,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        is_demo: false,
      };
      if (editingId) {
        await updateResource(editingId, payload);
        setMsg("Resource updated in database.");
        setEditingId(null);
      } else {
        await createResource(payload);
        setMsg("Verified resource added to directory.");
      }
      setForm(INITIAL_FORM);
      await load();
    } catch (e2) {
      setErr(e2?.response?.data?.detail || "Could not save resource.");
    }
  };

  const handleEdit = (r) => {
    setEditingId(r.id);
    setForm({
      name: r.name,
      category: r.category,
      address: r.address,
      city: r.city,
      state: r.state,
      latitude: String(r.latitude),
      longitude: String(r.longitude),
      contact_phone: r.contact_phone,
      description: r.description || "",
      source_name: r.source_name,
      verification_status: r.verification_status,
      availability_status: r.availability_status || "Unknown",
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this resource record?")) return;
    await deleteResource(id);
    setMsg("Resource removed.");
    await load();
  };

  const handleAvailabilityChange = async (id, availability_status) => {
    await updateResourceAvailability(id, { availability_status, verification_status: "Verified" });
    await load();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="rqv-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="font-display font-extrabold text-xl text-[#123B66]">
            {editingId ? "Edit Emergency Resource" : "Add Verified Emergency Resource"}
          </h1>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(INITIAL_FORM);
              }}
              className="text-xs font-bold text-[#718096] hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>
        {msg && <div className="p-3 rounded-xl bg-[#ECFDF5] text-xs text-[#239B77] font-semibold">{msg}</div>}
        {err && <div className="p-3 rounded-xl bg-[#FEF2F2] text-xs text-[#E63946] font-semibold">{err}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <input required placeholder="Facility Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E2E8F0]" />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white">
            {RESOURCE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input required placeholder="Contact Phone *" value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E2E8F0]" />
          <input required placeholder="Address *" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E2E8F0] sm:col-span-2" />
          <input required placeholder="City *" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E2E8F0]" />
          <input required type="number" step="any" placeholder="Latitude *" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E2E8F0]" />
          <input required type="number" step="any" placeholder="Longitude *" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E2E8F0]" />
          <select value={form.availability_status} onChange={(e) => setForm({ ...form, availability_status: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white">
            <option value="Available">Availability: Available</option>
            <option value="Limited">Availability: Limited</option>
            <option value="Unavailable">Availability: Unavailable</option>
            <option value="Unknown">Availability: Unknown</option>
          </select>
          <input required placeholder="Verification Source *" value={form.source_name} onChange={(e) => setForm({ ...form, source_name: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E2E8F0] sm:col-span-2" />
          <select value={form.verification_status} onChange={(e) => setForm({ ...form, verification_status: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white">
            <option value="Verified">Verified</option>
            <option value="Pending Review">Pending Review</option>
          </select>
        </div>
        <button type="submit" className="rqv-btn-primary !text-xs">
          <Plus className="w-4 h-4" /> {editingId ? "Save Changes" : "Add Verified Resource"}
        </button>
      </form>

      {/* Resource Map */}
      <div className="rqv-card p-4 space-y-2">
        <h2 className="font-bold text-sm text-[#123B66]">Verified Emergency Resources Map</h2>
        <DisasterLeafletMap resources={resources} heightClass="h-[280px]" />
      </div>

      <div className="rqv-card p-6 space-y-3">
        <h2 className="font-bold text-base text-[#123B66]">Registered Resources ({resources.length})</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {resources.map((r) => (
            <div key={r.id} className="p-4 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-[#123B66]">{r.name}</div>
                  <div className="text-[#1E73BE] font-semibold">{r.category}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => handleEdit(r)} title="Edit" className="p-1.5 rounded-lg bg-white border border-[#E2E8F0] text-[#1E73BE]">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => handleDelete(r.id)} title="Delete" className="p-1.5 rounded-lg bg-white border border-[#E2E8F0] text-[#E63946]">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="text-[#718096]">{r.address}, {r.city}</div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#E2E8F0]">
                <span className="text-[#239B77] font-semibold">{r.contact_phone}</span>
                <select
                  value={r.availability_status || "Unknown"}
                  onChange={(e) => handleAvailabilityChange(r.id, e.target.value)}
                  className="px-2 py-1 rounded-lg border border-[#E2E8F0] bg-white text-[11px] font-semibold"
                >
                  <option value="Available">Available</option>
                  <option value="Limited">Limited</option>
                  <option value="Unavailable">Unavailable</option>
                  <option value="Unknown">Unknown</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
