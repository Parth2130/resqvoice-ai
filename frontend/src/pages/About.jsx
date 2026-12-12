import { AlertTriangle, Bot, CheckCircle2, Globe, Shield, Users } from "lucide-react";

export default function About() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-8">
      <div className="rqv-card p-7 space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EBF4FC] text-[#1E73BE] text-xs font-bold">
          <Shield className="w-3.5 h-3.5" /> About ResQVoice AI
        </div>
        <h1 className="font-display font-extrabold text-3xl text-[#123B66]">
          Bridging Communication Gaps in Emergency Management
        </h1>
        <p className="text-sm text-[#263445] leading-relaxed">
          <strong>What is ResQVoice AI?</strong> ResQVoice AI is a multilingual, AI-assisted emergency
          reporting and human-supervised response coordination platform. It empowers citizens to report
          emergencies via voice, text, or images in English, Hindi, or Marathi, while equipping command
          centres and field responders with structured intelligence, verified resource directories, and
          real-time incident tracking.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rqv-card p-6 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#FEF2F2] text-[#E63946] flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-lg text-[#123B66]">The Emergency Communication Problem</h2>
          <ul className="space-y-2 text-xs text-[#718096] list-disc pl-4">
            <li>Language barriers prevent citizens from describing hazards clearly under stress.</li>
            <li>Complicated forms delay critical time when every second matters.</li>
            <li>Missing location coordinates or incomplete details slow responder routing.</li>
            <li>Duplicate reports overwhelm operators without structured comparison tools.</li>
            <li>Fragmented communication leaves citizens unaware of response progress.</li>
          </ul>
        </div>

        <div className="rqv-card p-6 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#EBF4FC] text-[#1E73BE] flex items-center justify-center">
            <Bot className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-lg text-[#123B66]">How Google Gemini Supports Operations</h2>
          <p className="text-xs text-[#718096] leading-relaxed">
            Six modular AI agents (Reporting, Classification, Priority, Location, Resource, and
            Coordination) interpret voice recordings, multilingual text, and uploaded images into
            validated JSON records, highlight missing information, flag potential duplicates, and
            recommend verified nearby resources.
          </p>
          <p className="text-xs text-[#263445] font-semibold">
            Every original citizen report is preserved untouched, and if AI is unavailable, the report
            is still safely saved in the database.
          </p>
        </div>
      </div>

      <div className="rqv-card p-7 space-y-4 border-l-4 border-l-[#239B77]">
        <div className="flex items-center gap-2 text-[#239B77] font-bold text-sm">
          <Users className="w-5 h-5" /> Why Human Verification Matters
        </div>
        <p className="text-xs sm:text-sm text-[#263445] leading-relaxed">
          AI models can misinterpret noisy audio, ambiguous photos, or subjective urgency. Therefore,
          <strong> ResQVoice AI never allows Gemini to independently dispatch emergency services or override
          human judgment.</strong> Command centre administrators must review AI recommendations alongside
          original citizen evidence, confirm priority levels, resolve duplicate flags, and explicitly
          authorize responder assignments.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
          {[
            "Report saved BEFORE AI runs",
            "Admin verification mandatory",
            "Full immutable audit trail",
          ].map((item) => (
            <div key={item} className="p-3 rounded-xl bg-[#ECFDF5] text-[#239B77] font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rqv-card p-6 flex items-center gap-4 bg-[#EBF4FC] border-[#1E73BE]/30">
        <Globe className="w-8 h-8 text-[#1E73BE] shrink-0" />
        <p className="text-xs text-[#263445] leading-relaxed">
          <strong>Prototype Notice:</strong> ResQVoice AI is an emergency reporting and coordination
          support prototype. It is not connected to official government emergency dispatch infrastructure.
          In immediate danger in India, always call <strong>112</strong> directly.
        </p>
      </div>
    </div>
  );
}
