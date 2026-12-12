import { useState } from "react";
import { AlertTriangle, Phone, X } from "lucide-react";

export default function EmergencyBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div
      role="region"
      aria-label="Official Emergency Services Disclaimer"
      className="bg-[#E63946] text-white px-4 py-2 text-xs sm:text-sm border-b border-[#C92A37]"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-start sm:items-center gap-2 flex-1 min-w-0">
          <span className="inline-block w-2 h-2 rounded-full bg-white mt-1.5 sm:mt-0 shrink-0 animate-pulse" />
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
          <p className="leading-snug text-xs">
            <strong className="font-bold">OFFICIAL EMERGENCY NOTICE:</strong>{" "}
            ResQVoice AI is an emergency reporting and coordination support platform.
            For immediate danger, contact the official emergency services directly.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href="tel:112"
            className="inline-flex items-center gap-1.5 bg-white text-[#E63946] hover:bg-[#FEF2F2] font-bold px-3.5 py-1 rounded-full text-xs shadow-sm transition-colors"
          >
            <Phone className="w-3.5 h-3.5" />
            Call 112 (India)
          </a>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss emergency notice"
            className="p-1 rounded-md hover:bg-white/20 text-white/90 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
