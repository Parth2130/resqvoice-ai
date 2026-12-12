import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

export default function CitizenProfile() {
  const { user, setUser } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [language, setLanguage] = useState(user?.preferred_language || "en");
  const [savedMsg, setSavedMsg] = useState("");

  const handleSave = async (e) => {
    e.preventDefault();
    setSavedMsg("");
    const { data } = await api.post("/api/auth/firebase-sync", {
      full_name: fullName,
      phone,
      preferred_language: language,
    });
    setUser(data);
    setSavedMsg("Profile preferences updated.");
  };

  return (
    <div className="rqv-card p-6 max-w-xl space-y-5">
      <div>
        <h1 className="font-display font-extrabold text-xl text-[#172033]">
          Citizen Profile & Preferences
        </h1>
        <p className="text-xs text-[#475569]">
          Account Role: <strong>{user?.role}</strong> • Email: {user?.email}
        </p>
      </div>

      {savedMsg && (
        <div className="p-3 rounded-xl bg-[#ECFDF5] text-[#20A477] text-xs font-semibold">
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#172033] mb-1">Full Name</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5EAF2] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#172033] mb-1">Phone</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5EAF2] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#172033] mb-1">Preferred Language</label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5EAF2] text-sm bg-white"
          >
            <option value="en">English</option>
            <option value="hi">Hindi (हिन्दी)</option>
            <option value="mr">Marathi (मराठी)</option>
          </select>
        </div>
        <button type="submit" className="rqv-btn-primary">Save Preferences</button>
      </form>
    </div>
  );
}
