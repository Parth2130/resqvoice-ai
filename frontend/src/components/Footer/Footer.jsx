import { Link } from "react-router-dom";
import { Phone, Shield } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-white border-t border-[#E5EAF2] mt-16">
      <div className="max-w-7xl mx-auto px-4 lg:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#5278E8] text-white flex items-center justify-center">
                <Shield className="w-4 h-4" />
              </div>
              <span className="font-display font-extrabold text-base text-[#172033]">
                ResQVoice AI
              </span>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed max-w-md">
              Detect Faster. Respond Smarter. Save Lives. Multilingual emergency
              reporting, Gemini AI incident analysis, location intelligence, and
              human-supervised response coordination.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FEF2F2] border border-[#E92335]/20 text-xs text-[#E92335] font-semibold">
              <Phone className="w-3.5 h-3.5" />
              Assistance platform only — in life-threatening emergencies, dial 112 (India).
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#172033] mb-3">
              Platform
            </h4>
            <ul className="space-y-2 text-xs text-[#475569]">
              <li><Link to="/dashboard" className="hover:text-[#5278E8]">Live Dashboard</Link></li>
              <li><Link to="/map" className="hover:text-[#5278E8]">Interactive Disaster Map</Link></li>
              <li><Link to="/report" className="hover:text-[#5278E8]">Report Emergency</Link></li>
              <li><Link to="/sos" className="hover:text-[#5278E8]">SOS Distress</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#172033] mb-3">
              Preparedness & Portals
            </h4>
            <ul className="space-y-2 text-xs text-[#475569]">
              <li><Link to="/safety-guide" className="hover:text-[#5278E8]">Disaster Safety Guide</Link></li>
              <li><Link to="/resources" className="hover:text-[#5278E8]">Emergency Resources</Link></li>
              <li><Link to="/ai-assistant" className="hover:text-[#5278E8]">AI Safety Assistant</Link></li>
              <li><Link to="/about" className="hover:text-[#5278E8]">Responsible AI & Architecture</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[#E5EAF2] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#475569]">
          <p>© {new Date().getFullYear()} ResQVoice AI. Human-supervised emergency coordination.</p>
          <p>Maps © OpenStreetMap contributors • Safety guidance aligned with NDMA India.</p>
        </div>
      </div>
    </footer>
  );
}
