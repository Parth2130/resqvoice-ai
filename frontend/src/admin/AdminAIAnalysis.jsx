import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bot, RefreshCw } from "lucide-react";
import { fetchAdminAIAnalyses, reanalyzeIncident } from "../services/incidentService";
import { getAIStatus } from "../services/aiService";
import { PriorityBadge } from "../components/Cards/StatusBadge";

export default function AdminAIAnalysis() {
  const [analyses, setAnalyses] = useState([]);
  const [aiStatus, setAiStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [rows, st] = await Promise.all([fetchAdminAIAnalyses(), getAIStatus()]);
      setAnalyses(rows || []);
      setAiStatus(st);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleRerun = async (incId) => {
    setBusyId(incId);
    try {
      await reanalyzeIncident(incId);
      await load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rqv-card p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl text-[#123B66] flex items-center gap-2">
            <Bot className="w-6 h-6 text-[#1E73BE]" /> 6-Agent AI Analysis Logs
          </h1>
          <p className="text-xs text-[#718096] mt-0.5">
            Mode: <strong>{aiStatus?.mode || "checking..."}</strong>
            {aiStatus?.model ? ` • Model: ${aiStatus.model}` : " • Deterministic Demo Fallback / Unavailable"}
          </p>
        </div>
        <button type="button" onClick={load} className="rqv-btn-outline !py-2 !px-3.5 !text-xs">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="rqv-card p-6 text-xs text-[#718096]">Loading AI analyses...</div>
      ) : (
        <div className="space-y-3">
          {analyses.map((a) => (
            <div key={a.id} className="rqv-card p-5 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Link to={`/admin/incidents/${a.incident_id}`} className="font-extrabold text-[#1E73BE] hover:underline">
                    {a.incident_code}
                  </Link>
                  <span className="font-bold text-[#123B66]">{a.detected_category || a.incident_category}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      a.status === "completed"
                        ? "bg-[#ECFDF5] text-[#239B77]"
                        : a.is_demo_fallback
                        ? "bg-[#FFF7ED] text-[#C2410C]"
                        : "bg-[#FEF2F2] text-[#E63946]"
                    }`}
                  >
                    {a.is_demo_fallback ? "DEMO FALLBACK (NOT GEMINI)" : a.status}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={a.recommended_priority || "Unassessed"} />
                  {a.confidence != null && (
                    <span className="font-semibold text-[#718096]">
                      Confidence: {Math.round(a.confidence * 100)}%
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={busyId === a.incident_id}
                    onClick={() => handleRerun(a.incident_id)}
                    className="rqv-btn-outline !py-1 !px-2.5 !text-[11px]"
                  >
                    <RefreshCw className={`w-3 h-3 ${busyId === a.incident_id ? "animate-spin" : ""}`} /> Re-run
                  </button>
                </div>
              </div>
              <p className="text-[#263445]">{a.summary || a.raw_error || "No summary recorded."}</p>
              <div className="text-[11px] text-[#718096]">
                Model: <code>{a.model_name || "none"}</code>
                {a.processing_time_ms != null && ` • ${a.processing_time_ms} ms`}
                {a.missing_information?.length > 0 && ` • Missing: ${a.missing_information.join(", ")}`}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
