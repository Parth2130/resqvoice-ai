import { AlertTriangle, FileText, Lock, Phone } from "lucide-react";

export function PrivacyPolicy() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
      <div className="rqv-card p-7 space-y-4">
        <div className="flex items-center gap-2 text-[#1E73BE] font-bold text-xs">
          <Lock className="w-4 h-4" /> PRIVACY POLICY
        </div>
        <h1 className="font-display font-extrabold text-3xl text-[#123B66]">
          Data Privacy & Citizen Protection
        </h1>
        <p className="text-xs text-[#718096]">
          ResQVoice AI collects only the minimum information required for emergency coordination.
        </p>
        <div className="space-y-3 text-xs text-[#263445] leading-relaxed">
          <p>
            <strong>1. Consent-Based Location:</strong> Browser GPS coordinates are requested only with
            your explicit permission. If declined, you may provide an address or select coordinates manually.
          </p>
          <p>
            <strong>2. Role-Based Access Control:</strong> Citizen contact numbers, names, and uploaded
            media are accessible only to the reporting citizen and authorized command-centre administrators.
            Unauthorized users and unrelated responders cannot access personal details.
          </p>
          <p>
            <strong>3. AI Processing & Original Records:</strong> When Gemini AI is enabled, report data
            is structured for triage assistance without modifying or deleting your original submission.
          </p>
        </div>
      </div>
    </div>
  );
}

export function TermsConditions() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
      <div className="rqv-card p-7 space-y-4">
        <div className="flex items-center gap-2 text-[#1E73BE] font-bold text-xs">
          <FileText className="w-4 h-4" /> TERMS & CONDITIONS
        </div>
        <h1 className="font-display font-extrabold text-3xl text-[#123B66]">
          Platform Terms of Use
        </h1>
        <div className="space-y-3 text-xs text-[#263445] leading-relaxed">
          <p>
            <strong>1. Coordination Support Prototype:</strong> ResQVoice AI is a demonstration and support
            platform. It does not replace official government 112 / police / fire / ambulance dispatch.
          </p>
          <p>
            <strong>2. Responsible Reporting:</strong> Users must submit truthful reports. Intentionally false
            reports may be rejected and logged in the administrative audit trail.
          </p>
          <p>
            <strong>3. Responder Verification:</strong> Registered responder accounts require administrator
            verification before accessing or accepting operational assignments.
          </p>
        </div>
      </div>
    </div>
  );
}

export function EmergencyDisclaimer() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
      <div className="rqv-card p-7 space-y-4 border-l-4 border-l-[#E63946]">
        <div className="flex items-center gap-2 text-[#E63946] font-bold text-xs">
          <AlertTriangle className="w-4 h-4" /> EMERGENCY DISCLAIMER
        </div>
        <h1 className="font-display font-extrabold text-3xl text-[#123B66]">
          Mandatory Emergency Safety Disclaimer
        </h1>
        <p className="text-sm font-semibold text-[#263445] leading-relaxed">
          ResQVoice AI is an emergency reporting and coordination support platform. For immediate danger,
          contact the official emergency services directly. Do not wait for this platform to process your report.
        </p>
        <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#E63946]/30 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#263445]">
            <strong>India Unified Emergency Number:</strong> Dial <strong>112</strong> (Police: 100, Fire: 101, Ambulance: 108).
          </div>
          <a href="tel:112" className="rqv-btn-danger !py-2 !px-4 !text-xs">
            <Phone className="w-3.5 h-3.5" /> Dial 112
          </a>
        </div>
        <p className="text-xs text-[#718096] leading-relaxed">
          AI-generated summaries, categories, and urgency assessments are advisory only. No automated AI
          system dispatches emergency responders without human verification and authorization.
        </p>
      </div>
    </div>
  );
}
