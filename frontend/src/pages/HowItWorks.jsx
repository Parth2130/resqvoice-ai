import {
  Activity,
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Mic,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";

const STAGES = [
  {
    step: "01",
    name: "REPORT",
    icon: Mic,
    actor: "Citizen",
    desc: "Citizen submits emergency report via Voice (EN/HI/MR), Text, or Images with consent-based GPS or manual location. Report is persisted immediately in the database.",
  },
  {
    step: "02",
    name: "UNDERSTAND",
    icon: Bot,
    actor: "Reporting Agent",
    desc: "Gemini transcribes audio, translates/summarizes multilingual text, inspects images cautiously, and lists missing critical details.",
  },
  {
    step: "03",
    name: "STRUCTURE",
    icon: Database,
    actor: "Classification, Priority, Location & Resource Agents",
    desc: "Structured Pydantic JSON extracts category, risk indicators, confidence, coordinate completeness, duplicate matches, and nearest verified resources.",
  },
  {
    step: "04",
    name: "VERIFY",
    icon: ShieldCheck,
    actor: "Human Administrator",
    desc: "Command-centre operator reviews original report, audio/images, and AI suggestions side-by-side to Verify, Reject, or Request Clarification.",
  },
  {
    step: "05",
    name: "REVIEW",
    icon: ClipboardCheck,
    actor: "Human Administrator",
    desc: "Operator confirms official urgency grade, resolves any flagged duplicate reports, and reviews recommended responder units.",
  },
  {
    step: "06",
    name: "COORDINATE",
    icon: Users,
    actor: "Admin & Field Responder",
    desc: "Admin authorizes responder assignment. Responder accepts or declines with reason, updates status to Responding → On Scene → Resolved.",
  },
  {
    step: "07",
    name: "TRACK",
    icon: Activity,
    actor: "Citizen & Admin",
    desc: "Citizen tracks real-time status timeline and notifications. Administrator reviews resolved incident before final Closure (CLOSED).",
  },
];

export default function HowItWorks() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-10">
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <span className="inline-block px-3 py-1 rounded-full bg-[#EBF4FC] text-[#1E73BE] text-xs font-bold">
          END-TO-END WORKFLOW
        </span>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#123B66]">
          How ResQVoice AI Works in 7 Stages
        </h1>
        <p className="text-sm text-[#718096]">
          AI accelerates understanding and structuring, while human command personnel retain complete
          decision-making authority.
        </p>
      </div>

      {/* Visual Workflow Diagram */}
      <div className="rqv-card p-6 bg-white">
        <div className="text-xs font-bold uppercase tracking-wider text-[#1E73BE] mb-4">
          Visual Architecture Flow
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {STAGES.map((s, idx) => (
            <div key={s.name} className="flex items-center gap-2">
              <div className="px-3.5 py-2.5 rounded-xl bg-[#F4F8FC] border border-[#E2E8F0] text-center min-w-[115px]">
                <div className="text-[10px] font-bold text-[#1E73BE]">STAGE {s.step}</div>
                <div className="text-xs font-extrabold text-[#123B66]">{s.name}</div>
                <div className="text-[10px] text-[#718096]">{s.actor}</div>
              </div>
              {idx < STAGES.length - 1 && (
                <ArrowRight className="w-4 h-4 text-[#1E73BE] hidden sm:block shrink-0" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Detailed Stage Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {STAGES.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.step} className="rqv-card p-6 space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-[#1E73BE] text-white flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#EBF4FC] text-[#1E73BE]">
                  Stage {s.step}
                </span>
              </div>
              <h2 className="font-bold text-lg text-[#123B66]">
                {s.name} <span className="text-xs font-semibold text-[#718096]">({s.actor})</span>
              </h2>
              <p className="text-xs text-[#718096] leading-relaxed">{s.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="rqv-card p-6 bg-[#ECFDF5] border-[#239B77]/30 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-6 h-6 text-[#239B77]" />
          <div>
            <div className="text-sm font-bold text-[#123B66]">Ready to test the workflow?</div>
            <div className="text-xs text-[#263445]">
              Submit a report as a citizen or explore the command centre using Demo Mode.
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/report" className="rqv-btn-danger !py-2 !px-4 !text-xs">
            Report Emergency
          </Link>
          <Link to="/login" className="rqv-btn-primary !py-2 !px-4 !text-xs">
            Open Demo Portals
          </Link>
        </div>
      </div>
    </div>
  );
}
