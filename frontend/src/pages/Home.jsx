import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Bot,
  Cpu,
  Database,
  MapPin,
  Mic,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { getSystemHealth } from "../services/aiService";
import { fetchAnalyticsSummary } from "../services/incidentService";

export default function Home() {
  const { t } = useLanguage();
  const [health, setHealth] = useState(null);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    getSystemHealth().then(setHealth).catch(() => setHealth(null));
    fetchAnalyticsSummary().then(setAnalytics).catch(() => setAnalytics(null));
  }, []);

  const integ = health?.integrations;
  const geminiStatus = integ?.gemini_ai?.configured
    ? "Gemini Active"
    : integ?.gemini_ai?.demo_fallback_enabled
    ? "Demo AI Fallback"
    : "Key Required";

  const telemetryRows = [
    {
      name: "Gemini AI Incident Engine",
      subtitle: "6 Agents: Report • Classify • Priority • Location • Resource • Coordinate",
      icon: Bot,
      iconBg: "bg-[#1E73BE]",
      status: integ ? geminiStatus : "Checking...",
      ok: Boolean(integ?.gemini_ai?.configured),
      demo: Boolean(!integ?.gemini_ai?.configured && integ?.gemini_ai?.demo_fallback_enabled),
    },
    {
      name: "Location Intelligence",
      subtitle: "Coordinate validation & OpenStreetMap Nominatim geocoding",
      icon: MapPin,
      iconBg: "bg-[#123B66]",
      status: integ ? (integ.location_intelligence.configured ? "Active" : "Offline") : "Checking...",
      ok: integ?.location_intelligence?.configured,
    },
    {
      name: "Emergency Resource Finder",
      subtitle: "Verified hospitals, fire stations, ambulances & shelters",
      icon: Database,
      iconBg: "bg-[#239B77]",
      status: integ ? (integ.resource_finder.configured ? "Connected" : "Degraded") : "Checking...",
      ok: integ?.resource_finder?.configured,
    },
    {
      name: "Human-Supervised Triage",
      subtitle: "Mandatory administrator verification & responder authorization",
      icon: ShieldCheck,
      iconBg: "bg-[#123B66]",
      status: integ ? (integ.incident_coordination.configured ? "Active" : "Degraded") : "Checking...",
      ok: integ?.incident_coordination?.configured,
    },
    {
      name: "Real-Time WebSocket Alerts",
      subtitle: "Live status tracking, notifications & audit-logged updates",
      icon: Activity,
      iconBg: "bg-[#E63946]",
      status: integ ? (integ.realtime_monitoring.configured ? "Connected" : "Offline") : "Checking...",
      ok: integ?.realtime_monitoring?.configured,
    },
  ];

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden bg-white border-b border-[#E2E8F0] py-12 lg:py-16">
        {/* Subtle background emergency management grid/waves SVG */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.04]"
          viewBox="0 0 1200 500"
          fill="none"
        >
          <circle cx="960" cy="240" r="220" stroke="#1E73BE" strokeWidth="2" />
          <circle cx="960" cy="240" r="150" stroke="#1E73BE" strokeWidth="2" strokeDasharray="8 8" />
          <circle cx="960" cy="240" r="80" stroke="#E63946" strokeWidth="2" />
          <path d="M0 400 Q 300 320 600 390 T 1200 360" stroke="#123B66" strokeWidth="2" />
        </svg>

        <div className="relative max-w-7xl mx-auto px-4 lg:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EBF4FC] border border-[#1E73BE]/30 text-xs font-bold text-[#1E73BE]">
              <Sparkles className="w-3.5 h-3.5" />
              {t.hero.badge}
            </div>

            <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-[50px] leading-[1.09] tracking-tight text-[#123B66]">
              {t.hero.heading}
            </h1>

            <p className="text-base sm:text-lg text-[#718096] leading-relaxed max-w-2xl">
              {t.hero.description}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/report" className="rqv-btn-danger !px-6 !py-3 shadow-sm">
                <ShieldAlert className="w-4 h-4" />
                {t.hero.reportBtn}
              </Link>
              <Link to="/dashboard" className="rqv-btn-primary !px-6 !py-3">
                <Activity className="w-4 h-4" />
                {t.hero.exploreBtn}
              </Link>
              <Link
                to="/sos"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm text-[#E63946] bg-[#FEF2F2] border border-[#E63946]/30 hover:bg-[#FEE2E2] transition-colors"
              >
                <Radio className="w-4 h-4" />
                {t.hero.sosBtn}
              </Link>
            </div>

            {/* Real DB summary strip */}
            {analytics?.kpis && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 pt-2 max-w-xl">
                <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
                  <div className="text-[10px] font-bold uppercase text-[#718096]">Total Reports</div>
                  <div className="text-lg font-extrabold text-[#123B66]">{analytics.kpis.total_incidents}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
                  <div className="text-[10px] font-bold uppercase text-[#718096]">Active</div>
                  <div className="text-lg font-extrabold text-[#1E73BE]">{analytics.kpis.active_incidents}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
                  <div className="text-[10px] font-bold uppercase text-[#718096]">Resolved</div>
                  <div className="text-lg font-extrabold text-[#239B77]">{analytics.kpis.resolved_incidents}</div>
                </div>
                <div className="hidden sm:block p-3 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]">
                  <div className="text-[10px] font-bold uppercase text-[#718096]">Verified Units</div>
                  <div className="text-lg font-extrabold text-[#123B66]">{analytics.kpis.verified_responders_total}</div>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: EMERGENCY RESPONSE ILLUSTRATION + TELEMETRY MATRIX */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rqv-card p-5 space-y-4">
              {/* Crisp inline emergency coordination visual */}
              <div className="rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E73BE]">
                    Verified Coordination Pipeline
                  </div>
                  <div className="text-sm font-extrabold text-[#123B66] mt-0.5">
                    Voice / Text / Photo → 6 AI Agents → Human Command
                  </div>
                  <p className="text-[11px] text-[#718096] mt-1">
                    AI assists triage; authorized administrators approve every dispatch.
                  </p>
                </div>
                <svg className="w-16 h-16 shrink-0" viewBox="0 0 64 64" fill="none" aria-label="Emergency coordination badge">
                  <rect width="64" height="64" rx="16" fill="#EBF4FC" />
                  <path d="M32 10L50 18V31C50 42.5 42.3 52.1 32 55C21.7 52.1 14 42.5 14 31V18L32 10Z" fill="#1E73BE" />
                  <path d="M32 22V42M22 32H42" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
                  <circle cx="50" cy="14" r="6" fill="#E63946" stroke="#FFFFFF" strokeWidth="2" />
                </svg>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      health ? "bg-[#239B77] animate-pulse" : "bg-[#FF9F43]"
                    }`}
                  />
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#123B66]">
                    Live System Status
                  </span>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EBF4FC] text-[#1E73BE]">
                  {health?.environment === "development" ? "DEMO / DEV READY" : "LIVE"}
                </span>
              </div>

              <div className="space-y-2">
                {telemetryRows.map((row) => {
                  const Icon = row.icon;
                  return (
                    <div
                      key={row.name}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-xl ${row.iconBg} text-white flex items-center justify-center shrink-0`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#123B66] truncate">{row.name}</div>
                          <div className="text-[11px] text-[#718096] truncate">{row.subtitle}</div>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                          row.ok
                            ? "bg-[#ECFDF5] text-[#239B77]"
                            : row.demo
                            ? "bg-[#FFF7ED] text-[#C2410C]"
                            : "bg-slate-100 text-[#718096]"
                        }`}
                      >
                        {row.status}
                      </span>
                    </div>
                  );
                })}
              </div>

              <Link
                to="/map"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#123B66] hover:bg-[#0D2B4A] text-white font-semibold text-xs transition-colors"
              >
                <span>Open Live Incident Map</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CORE CAPABILITIES */}
      <section className="max-w-7xl mx-auto px-4 lg:px-6 py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#123B66]">
              Designed for Real-World Public Safety Coordination
            </h2>
            <p className="text-sm text-[#718096] mt-1.5">
              Removing language and coordination bottlenecks while enforcing mandatory human verification.
            </p>
          </div>
          <Link to="/features" className="text-xs font-bold text-[#1E73BE] hover:underline">
            Explore all 8 core features →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: Mic,
              title: "Multilingual Voice & Text",
              desc: "Report emergencies in English, Hindi, or Marathi using browser voice recording, text, and photo evidence.",
            },
            {
              icon: Cpu,
              title: "6 Specialized Gemini Agents",
              desc: "Modular Reporting, Classification, Priority, Location, Resource, and Coordination agents with Pydantic validation.",
            },
            {
              icon: MapPin,
              title: "Geospatial Awareness",
              desc: "Consent-based GPS capture, manual map picker fallback, and nearby verified emergency resources.",
            },
            {
              icon: ShieldCheck,
              title: "Human-Supervised Control",
              desc: "Zero autonomous AI dispatch. Every verification, priority grade, and responder assignment requires admin approval.",
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="rqv-card-hover p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#EBF4FC] text-[#1E73BE] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-[#123B66]">{f.title}</h3>
                <p className="text-xs text-[#718096] leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* WORKFLOW PREVIEW */}
      <section className="bg-white border-y border-[#E2E8F0] py-12">
        <div className="max-w-7xl mx-auto px-4 lg:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="font-display font-extrabold text-2xl text-[#123B66]">
                7-Stage Human-Supervised Response Pipeline
              </h2>
              <p className="text-xs text-[#718096] mt-1">
                From citizen report submission to verified closure with full audit traceability.
              </p>
            </div>
            <Link to="/how-it-works" className="rqv-btn-outline !py-2 !px-4 !text-xs">
              View Full Workflow Diagram
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {["1. REPORT", "2. UNDERSTAND", "3. STRUCTURE", "4. VERIFY", "5. REVIEW", "6. COORDINATE", "7. TRACK"].map(
              (stage, i) => (
                <div
                  key={stage}
                  className={`p-3.5 rounded-xl border text-center ${
                    i === 3 || i === 4
                      ? "bg-[#EBF4FC] border-[#1E73BE]/40"
                      : "bg-[#F4F8FC] border-[#E2E8F0]"
                  }`}
                >
                  <div className="text-xs font-extrabold text-[#123B66]">{stage}</div>
                </div>
              )
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
