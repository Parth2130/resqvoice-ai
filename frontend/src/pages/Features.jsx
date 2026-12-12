import {
  Activity,
  Bot,
  CopyCheck,
  Database,
  Gauge,
  Languages,
  MapPin,
  Users,
} from "lucide-react";

const FEATURES = [
  {
    icon: Languages,
    title: "1. Multilingual Reporting",
    summary: "Report emergencies effortlessly in English, Hindi, or Marathi.",
    explanation:
      "Citizens can record audio using the browser MediaRecorder API, write text descriptions, or attach scene photos. All reporting instructions adapt to the user's selected language.",
  },
  {
    icon: Bot,
    title: "2. Gemini Incident Analysis",
    summary: "Structured JSON extraction across voice, text, and images.",
    explanation:
      "Google Gemini interprets spoken or written reports, transcribes audio, notes image observations carefully, identifies missing facts, and generates follow-up questions without altering the original submission.",
  },
  {
    icon: Gauge,
    title: "3. Urgency Assessment",
    summary: "Transparent rule-assisted priority recommendations.",
    explanation:
      "Combines deterministic life-safety rules (SOS flags, entrapment/medical keywords, location completeness) with AI reasoning to suggest Critical, High, Medium, or Low priority with confidence scores — always awaiting admin approval.",
  },
  {
    icon: MapPin,
    title: "4. GPS & Interactive Map",
    summary: "Consent-based geolocation with manual map picker fallback.",
    explanation:
      "Captures browser GPS latitude, longitude, accuracy, and timestamp with explicit user consent. If GPS is denied or unavailable, citizens can click on an interactive OpenStreetMap or enter addresses manually.",
  },
  {
    icon: CopyCheck,
    title: "5. Duplicate Detection",
    summary: "Flags overlapping reports without deleting citizen data.",
    explanation:
      "Compares incident category, Haversine distance, submission time, and text overlap to highlight potential duplicates for command-centre operators to mark, link, or keep separate.",
  },
  {
    icon: Database,
    title: "6. Resource Finder",
    summary: "Real database-backed hospitals, fire stations, police, and shelters.",
    explanation:
      "Ranks verified emergency facilities by distance and relevance without fabricating operational availability or unverified contact numbers.",
  },
  {
    icon: Users,
    title: "7. Responder Coordination",
    summary: "Human-authorized assignments with clear responder workflows.",
    explanation:
      "Verified responders receive authorized assignments, view location maps and admin instructions, and update status through Accepted, Responding, On Scene, and Resolved.",
  },
  {
    icon: Activity,
    title: "8. Live Status Tracking",
    summary: "Real-time WebSocket alerts and full incident timelines.",
    explanation:
      "Citizens track every verified transition from SUBMITTED through CLOSED, while admins and responders receive instant WebSocket notifications and unread counters.",
  },
];

export default function Features() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <span className="inline-block px-3 py-1 rounded-full bg-[#EBF4FC] text-[#1E73BE] text-xs font-bold">
          PLATFORM CAPABILITIES
        </span>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#123B66]">
          Eight Core Emergency Coordination Features
        </h1>
        <p className="text-sm text-[#718096]">
          Every module in ResQVoice AI is backed by database persistence, role-based access control, and
          mandatory human oversight.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {FEATURES.map((feat) => {
          const Icon = feat.icon;
          return (
            <div key={feat.title} className="rqv-card-hover p-6 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#EBF4FC] text-[#1E73BE] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-base text-[#123B66]">{feat.title}</h2>
                  <p className="text-xs font-semibold text-[#1E73BE]">{feat.summary}</p>
                </div>
              </div>
              <p className="text-xs text-[#718096] leading-relaxed">{feat.explanation}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
