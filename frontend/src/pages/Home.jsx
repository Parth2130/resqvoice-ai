import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  Database,
  Globe,
  Languages,
  MapPin,
  Mic,
  Radio,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { getSystemHealth } from "../services/aiService";
import { fetchAnalyticsSummary } from "../services/incidentService";

export default function Home() {
  const [health, setHealth] = useState(null);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    getSystemHealth().then(setHealth).catch(() => setHealth(null));
    fetchAnalyticsSummary().then(setAnalytics).catch(() => setAnalytics(null));
  }, []);

  const integ = health?.integrations;

  const telemetryRows = [
    {
      name: "Gemini AI Incident Engine",
      subtitle: "6 Agents: Report • Classify • Priority • Location • Resource • Coordinate",
      icon: Bot,
      iconBg: "bg-[#5278E8]",
      status: integ ? (integ.gemini_ai.configured ? "Active" : "Not Configured") : "Checking...",
      ok: integ?.gemini_ai?.configured,
    },
    {
      name: "Location Intelligence",
      subtitle: "Coordinate validation & OpenStreetMap Nominatim geocoding",
      icon: MapPin,
      iconBg: "bg-[#60A5FA]",
      status: integ ? (integ.location_intelligence.configured ? "Active" : "Offline") : "Checking...",
      ok: integ?.location_intelligence?.configured,
    },
    {
      name: "Emergency Resource Finder",
      subtitle: "Verified hospitals, fire stations, ambulances & shelters",
      icon: Database,
      iconBg: "bg-[#20A477]",
      status: integ ? (integ.resource_finder.configured ? "Connected" : "Degraded") : "Checking...",
      ok: integ?.resource_finder?.configured,
    },
    {
      name: "Incident Coordination",
      subtitle: "Human-supervised triage, verification & responder assignment",
      icon: ShieldCheck,
      iconBg: "bg-[#172033]",
      status: integ ? (integ.incident_coordination.configured ? "Active" : "Degraded") : "Checking...",
      ok: integ?.incident_coordination?.configured,
    },
    {
      name: "Real-Time Status Monitoring",
      subtitle: "FastAPI WebSockets & live audit-logged status updates",
      icon: Activity,
      iconBg: "bg-[#E92335]",
      status: integ ? (integ.realtime_monitoring.configured ? "Connected" : "Offline") : "Checking...",
      ok: integ?.realtime_monitoring?.configured,
    },
  ];

  return (
    <div>
      {/* HERO */}
      <section className="bg-white border-b border-[#E5EAF2] py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFF6FF] border border-[#60A5FA]/30 text-xs font-semibold text-[#5278E8]">
              <Sparkles className="w-3.5 h-3.5" />
              Next-Gen AI Emergency Management Platform
            </div>

            <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-[52px] leading-[1.08] tracking-tight text-[#172033]">
              When Every Second Matters,{" "}
              <span className="text-[#5278E8]">Intelligence Matters.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-2xl">
              An intelligent emergency management platform connecting
              multilingual reporting, AI-powered incident understanding,
              location awareness and human-supervised response coordination.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/dashboard" className="rqv-btn-primary">
                <Activity className="w-4 h-4" />
                Explore Live Dashboard
              </Link>
              <Link
                to="/report"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-[#E92335] bg-white border border-[#E92335]/30 hover:bg-[#FEF2F2] transition-colors"
              >
                <ShieldAlert className="w-4 h-4" />
                Report an Emergency
              </Link>
              <Link
                to="/ai-assistant"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-[#5278E8] bg-[#EFF6FF] border border-[#60A5FA]/40 hover:bg-[#DBEAFE] transition-colors"
              >
                <Bot className="w-4 h-4" />
                Ask AI Assistant
              </Link>
              <Link to="/sos" className="rqv-btn-danger">
                <Radio className="w-4 h-4" />
                SOS Distress
              </Link>
            </div>
          </div>

          {/* RIGHT: LIVE TELEMETRY MATRIX */}
          <div className="lg:col-span-5">
            <div className="rqv-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      health ? "bg-[#20A477] animate-pulse" : "bg-amber-400"
                    }`}
                  />
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#172033]">
                    Live Telemetry Matrix
                  </span>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#5278E8]">
                  REAL-TIME
                </span>
              </div>

              <div className="space-y-2.5">
                {telemetryRows.map((row) => {
                  const Icon = row.icon;
                  return (
                    <div
                      key={row.name}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl ${row.iconBg} text-white flex items-center justify-center shrink-0`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#172033] truncate">
                            {row.name}
                          </div>
                          <div className="text-[11px] text-[#475569] truncate">
                            {row.subtitle}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                          row.ok
                            ? "bg-[#ECFDF5] text-[#20A477]"
                            : "bg-amber-50 text-amber-700"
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
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#172033] hover:bg-[#0F172A] text-white font-semibold text-xs transition-colors"
              >
                <span>View Interactive Disaster Map</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* KEY FEATURES */}
      <section className="max-w-7xl mx-auto px-4 lg:px-6 py-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#172033]">
            Key Platform Capabilities
          </h2>
          <p className="text-sm text-[#475569] mt-2">
            Built to transform unstructured voice, text, and photo reports into
            verified, location-aware emergency coordination.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: Mic,
              title: "Multilingual Voice & Text",
              desc: "Report emergencies in English, Hindi, or Marathi using real browser audio recording, text, and photo evidence.",
            },
            {
              icon: Cpu,
              title: "6 Specialized Gemini Agents",
              desc: "Modular Reporting, Classification, Priority, Location, Resource, and Coordination agents with Pydantic validation.",
            },
            {
              icon: MapPin,
              title: "Geospatial Awareness",
              desc: "Consent-based GPS capture, reverse geocoding, marker clustering, and nearby verified emergency resources.",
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
                <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] text-[#5278E8] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-[#172033]">{f.title}</h3>
                <p className="text-xs text-[#475569] leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-white border-y border-[#E5EAF2] py-14">
        <div className="max-w-7xl mx-auto px-4 lg:px-6">
          <div className="mb-10">
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#172033]">
              How ResQVoice AI Works
            </h2>
            <p className="text-sm text-[#475569] mt-1">
              End-to-end human-in-the-loop emergency coordination workflow.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                step: "01",
                title: "Citizen Reports",
                desc: "Submit voice, text, images, and GPS coordinates in English, Hindi, or Marathi — or trigger SOS distress.",
              },
              {
                step: "02",
                title: "Gemini AI Analyzes",
                desc: "Six agents extract facts, flag duplicates, suggest priority with uncertainty visible, and match nearby resources.",
              },
              {
                step: "03",
                title: "Command Verifies",
                desc: "Authorized administrators review evidence, confirm priority, and approve verified responder assignments.",
              },
              {
                step: "04",
                title: "Responders Execute",
                desc: "Field responders accept assignments, update En Route / On Scene / Resolved progress in real time.",
              },
            ].map((s) => (
              <div key={s.step} className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#E5EAF2] space-y-2">
                <span className="text-xs font-extrabold text-[#5278E8] bg-[#EEF2FF] px-2.5 py-1 rounded-full">
                  STEP {s.step}
                </span>
                <h3 className="font-bold text-base text-[#172033] pt-1">{s.title}</h3>
                <p className="text-xs text-[#475569] leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* THREE USER PORTALS */}
      <section className="max-w-7xl mx-auto px-4 lg:px-6 py-14">
        <div className="mb-8">
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#172033]">
            Three Connected User Portals
          </h2>
          <p className="text-sm text-[#475569] mt-1">
            Role-based access control enforced on FastAPI and PostgreSQL.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: "Citizen Portal",
              badge: "PUBLIC & CITIZENS",
              color: "text-[#5278E8] bg-[#EEF2FF]",
              points: [
                "Multilingual voice, text & photo reporting",
                "Consent-based GPS coordinate capture",
                "Track unique incident IDs (RQV-2026-XXXX)",
                "Dedicated SOS Distress & 112 reminder",
              ],
              cta: "Open Citizen Portal",
              to: "/citizen",
            },
            {
              title: "Admin / Command Centre",
              badge: "SUPERVISED COMMAND",
              color: "text-[#E92335] bg-[#FEF2F2]",
              points: [
                "Live KPIs, Recharts analytics & GIS map",
                "Verify, reject, or request missing info",
                "Review AI priority & duplicate flags",
                "Approve responder assignments & audit logs",
              ],
              cta: "Open Command Centre",
              to: "/admin",
            },
            {
              title: "Responder Portal",
              badge: "FIELD UNITS",
              color: "text-[#20A477] bg-[#ECFDF5]",
              points: [
                "View authorized admin-approved assignments",
                "Accept or decline with documented reason",
                "Update En Route, On Scene & Resolved status",
                "Real-time WebSocket notifications",
              ],
              cta: "Open Responder Portal",
              to: "/responder",
            },
          ].map((p) => (
            <div key={p.title} className="rqv-card p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <span className={`inline-block text-[10px] font-bold px-2.5 py-1 rounded-full ${p.color}`}>
                  {p.badge}
                </span>
                <h3 className="font-bold text-lg text-[#172033]">{p.title}</h3>
                <ul className="space-y-2">
                  {p.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2 text-xs text-[#475569]">
                      <CheckCircle2 className="w-4 h-4 text-[#20A477] shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link to={p.to} className="rqv-btn-outline w-full">
                {p.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* AI AGENT ARCHITECTURE + PREPAREDNESS + LIVE COMMUNITY STATS */}
      <section className="bg-white border-t border-[#E5EAF2] py-14">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 space-y-12">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display font-extrabold text-2xl text-[#172033]">
                  Six-Agent Gemini AI Architecture
                </h2>
                <p className="text-xs text-[#475569] mt-1">
                  Server-side Pydantic-validated intelligence with deterministic safety guardrails.
                </p>
              </div>
              <Link to="/about" className="text-xs font-bold text-[#5278E8] hover:underline">
                View Responsible AI Policy →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                ["1. Reporting Agent", "Processes English, Hindi & Marathi text, audio & images; identifies missing info."],
                ["2. Classification Agent", "Extracts structured category, hazards, people affected & location clues as JSON."],
                ["3. Priority Assistant", "Combines deterministic life-safety rules with Gemini reasoning & confidence."],
                ["4. Location Agent", "Validates coordinates, assesses completeness & reverse-geocodes via Nominatim."],
                ["5. Resource Agent", "Matches verified hospitals, fire brigades & shelters with traceable source dates."],
                ["6. Coordination Agent", "Drafts responder & action recommendations for mandatory human approval."],
              ].map(([name, desc]) => (
                <div key={name} className="p-4 rounded-xl bg-[#EFF6FF]/60 border border-[#60A5FA]/30">
                  <div className="text-xs font-bold text-[#5278E8]">{name}</div>
                  <p className="text-xs text-[#475569] mt-1 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Preparedness */}
            <div className="rqv-card p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#20A477]">
                <Shield className="w-4 h-4" /> EMERGENCY PREPAREDNESS
              </div>
              <h3 className="font-display font-bold text-xl text-[#172033]">
                NDMA-Aligned Before, During & After Action Guides
              </h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Explore structured survival checklists for Earthquake, Flood, Cyclone, Fire,
                Landslide, Lightning, Extreme Heat, Heavy Rain, and 72-Hour Emergency Kits.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link to="/safety-guide" className="rqv-btn-primary !text-xs">
                  Open Safety Guide
                </Link>
                <Link to="/resources" className="rqv-btn-outline !text-xs">
                  Find Verified Resources
                </Link>
              </div>
            </div>

            {/* Live Database Impact */}
            <div className="rqv-card p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#5278E8]">
                <Globe className="w-4 h-4" /> LIVE DATABASE METRICS
              </div>
              <h3 className="font-display font-bold text-xl text-[#172033]">
                Real-Time Operational Snapshot
              </h3>
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2]">
                  <div className="text-[11px] font-semibold text-[#475569]">Logged Incidents</div>
                  <div className="text-2xl font-extrabold text-[#172033] mt-1">
                    {analytics ? analytics.kpis.total_incidents : "—"}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2]">
                  <div className="text-[11px] font-semibold text-[#475569]">Verified Units</div>
                  <div className="text-2xl font-extrabold text-[#5278E8] mt-1">
                    {analytics ? analytics.kpis.verified_responders_total : "—"}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2]">
                  <div className="text-[11px] font-semibold text-[#475569]">Resolved</div>
                  <div className="text-2xl font-extrabold text-[#20A477] mt-1">
                    {analytics ? analytics.kpis.resolved_incidents : "—"}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[#475569]">
                <Languages className="w-3.5 h-3.5 text-[#5278E8]" />
                <span>Supports English, Hindi (हिन्दी), and Marathi (मराठी)</span>
                <Users className="w-3.5 h-3.5 text-[#20A477] ml-2" />
                <span>3 Role-Isolated Portals</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
