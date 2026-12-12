import { useEffect, useState } from "react";
import { fetchResponders } from "../services/incidentService";
import { useAuth } from "../context/AuthContext";

export default function ResponderProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    fetchResponders().then((l) => setProfile(l[0] || null)).catch(() => {});
  }, []);

  return (
    <div className="rqv-card p-6 max-w-xl space-y-4">
      <h1 className="font-display font-extrabold text-xl text-[#172033]">
        Responder Unit Profile
      </h1>
      <div className="space-y-2 text-xs text-[#475569]">
        <div><strong>Officer Name:</strong> {user?.full_name}</div>
        <div><strong>Email:</strong> {user?.email}</div>
        <div><strong>Unit Name:</strong> {profile?.unit_name || "—"}</div>
        <div><strong>Badge Number:</strong> {profile?.badge_number || "—"}</div>
        <div><strong>Specialization:</strong> {profile?.specialization || "—"}</div>
        <div><strong>Station:</strong> {profile?.station_name}, {profile?.city}</div>
        <div><strong>Verification Status:</strong> {profile?.is_verified ? "Verified by Command Centre" : "Pending Verification"}</div>
      </div>
    </div>
  );
}
