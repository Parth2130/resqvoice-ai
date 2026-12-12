import { CheckCircle2, Lock, ShieldAlert, ShieldCheck } from "lucide-react";

export default function About() {
  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-6 py-10 space-y-8">
      <div className="rqv-card p-7 space-y-3">
        <span className="inline-block text-xs font-bold px-3 py-1 rounded-full bg-[#EEF2FF] text-[#5278E8]">
          ABOUT RESQVOICE AI
        </span>
        <h1 className="font-display font-extrabold text-3xl text-[#172033]">
          Responsible AI & Human-Supervised Emergency Coordination
        </h1>
        <p className="text-sm text-[#475569] leading-relaxed">
          ResQVoice AI converts unstructured citizen reports across English, Hindi,
          and Marathi (via voice, text, images, and GPS) into organized incident
          records reviewed by authorized human command-centre operators.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rqv-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#20A477]">
            <ShieldCheck className="w-5 h-5" /> Responsible AI Safeguards
          </div>
          <ul className="space-y-2.5 text-xs text-[#475569]">
            {[
              "AI must not independently dispatch police, fire, or ambulance services.",
              "AI-suggested priority is strictly advisory; human administrators set approved priority.",
              "Duplicate reports are flagged with similarity scores, never silently discarded.",
              "AI uncertainty and missing information are displayed transparently.",
              "Images alone never confirm an emergency or establish location.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#20A477] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rqv-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#5278E8]">
            <Lock className="w-5 h-5" /> Security & Privacy Architecture
          </div>
          <ul className="space-y-2.5 text-xs text-[#475569]">
            {[
              "Server-side Gemini API key isolation — never exposed in frontend code.",
              "Firebase Authentication & server-verified role-based access control (RBAC).",
              "Explicit user consent required before browser GPS access.",
              "Restricted media access — uploaded photos and audio served only to authorized roles.",
              "Full audit logging of every verification, priority update, and responder assignment.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#5278E8] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#FEF2F2] border border-[#E92335]/30 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-[#E92335] shrink-0 mt-0.5" />
        <div className="text-xs text-[#172033] leading-relaxed">
          <strong className="text-[#E92335]">Official Disclaimer:</strong> ResQVoice AI is
          an assistance and coordination platform, NOT a replacement for official
          government emergency services. In any immediate life-threatening emergency,
          dial <strong>112</strong> (India) or your local official emergency number directly.
        </div>
      </div>
    </div>
  );
}
