import { Link } from "react-router-dom";
import { Phone, Shield } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-white border-t border-[#E2E8F0] mt-16">
      <div className="max-w-7xl mx-auto px-4 lg:px-6 py-10">
        <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#E63946]/25 mb-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#263445] leading-relaxed max-w-4xl">
            <strong className="text-[#E63946]">Emergency Disclaimer:</strong>{" "}
            ResQVoice AI is an emergency reporting and coordination support platform.
            For immediate danger, contact the official emergency services directly.
            Do not wait for this platform to process your report.
          </p>
          <a
            href="tel:112"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E63946] text-white text-xs font-bold hover:bg-[#C92A37] shrink-0"
          >
            <Phone className="w-3.5 h-3.5" /> Official India Emergency: 112
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#1E73BE] text-white flex items-center justify-center">
                <Shield className="w-4 h-4" />
              </div>
              <span className="font-display font-extrabold text-base text-[#123B66]">
                ResQVoice AI
              </span>
            </div>
            <p className="text-xs text-[#718096] leading-relaxed max-w-md">
              Detect Faster. Respond Smarter. Save Lives. Multilingual emergency
              reporting, Gemini AI incident analysis, location intelligence, and
              human-supervised response coordination.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#123B66] mb-3">
              Platform
            </h4>
            <ul className="space-y-2 text-xs text-[#718096]">
              <li><Link to="/about" className="hover:text-[#1E73BE]">About Us</Link></li>
              <li><Link to="/features" className="hover:text-[#1E73BE]">Features</Link></li>
              <li><Link to="/how-it-works" className="hover:text-[#1E73BE]">How It Works</Link></li>
              <li><Link to="/contact" className="hover:text-[#1E73BE]">Contact & Feedback</Link></li>
              <li><Link to="/awareness" className="hover:text-[#1E73BE]">Emergency Awareness</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#123B66] mb-3">
              Governance & Legal
            </h4>
            <ul className="space-y-2 text-xs text-[#718096]">
              <li><Link to="/privacy" className="hover:text-[#1E73BE]">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-[#1E73BE]">Terms & Conditions</Link></li>
              <li><Link to="/disclaimer" className="hover:text-[#1E73BE]">Emergency Disclaimer</Link></li>
              <li><Link to="/resources" className="hover:text-[#1E73BE]">Verified Resources</Link></li>
              <li><Link to="/dashboard" className="hover:text-[#1E73BE]">Live Operations Dashboard</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[#E2E8F0] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#718096]">
          <p>© {new Date().getFullYear()} ResQVoice AI. Human-supervised emergency coordination prototype (not official government dispatch).</p>
          <p>Maps © OpenStreetMap contributors • Official India Emergency: 112</p>
        </div>
      </div>
    </footer>
  );
}
