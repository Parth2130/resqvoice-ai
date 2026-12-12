import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  BriefcaseMedical,
  CheckCircle2,
  CloudLightning,
  CloudRain,
  ExternalLink,
  Flame,
  Mountain,
  Sun,
  Waves,
  Wind,
} from "lucide-react";

const GUIDES = [
  {
    id: "earthquake",
    name: "Earthquake",
    title: "Earthquake Safety",
    subtitle: "Seismic tremors, structural shaking & secondary aftershocks",
    icon: Activity,
    sourceLabel: "NDMA Official Guide",
    sourceUrl: "https://ndma.gov.in/Natural-Hazards/Earthquakes",
    before: [
      "Fasten heavy shelves, mirrors, and ceiling fixtures securely to structural walls.",
      "Identify safe spots in each room: under sturdy desks or beside interior load-bearing walls.",
      "Know where and how to shut off main gas valves, water lines, and electricity breakers.",
      "Keep an emergency go-bag, torch, whistle, and essential medicines accessible.",
    ],
    during: [
      "DROP to the ground immediately, COVER under a sturdy table or desk, and HOLD ON until shaking stops.",
      "If in bed, stay there and protect your head and neck with a pillow.",
      "Stay away from glass windows, exterior doors, tall bookcases, and heavy masonry.",
      "If outdoors, move to an open area away from buildings, streetlights, and utility wires.",
    ],
    after: [
      "Check yourself and family members for injuries; administer basic first aid.",
      "Inspect your residence for gas leaks (smell) or damaged electrical lines; do NOT light matches.",
      "Expect aftershocks and be prepared to Drop, Cover, and Hold On again.",
      "Follow official NDMA / state disaster authority broadcasts before re-entering damaged buildings.",
    ],
  },
  {
    id: "flood",
    name: "Flood",
    title: "Flood & Flash Flood Safety",
    subtitle: "Rising water levels, urban waterlogging & river overflow",
    icon: Waves,
    sourceLabel: "NDMA Official Guide",
    sourceUrl: "https://ndma.gov.in/Natural-Hazards/Floods",
    before: [
      "Store drinking water, dry rations, documents, and medicines in waterproof containers on higher shelves.",
      "Clear household drains and avoid building/parking in low-lying floodplains.",
      "Identify the nearest elevated relief shelter and safe evacuation routes.",
    ],
    during: [
      "Move immediately to higher ground or upper floors when water rises; never wait for water to enter.",
      "Do NOT walk, swim, or drive through moving floodwaters — 15 cm of fast water can sweep a person away.",
      "Switch off main electrical supply and gas valves if water approaches outlets or appliances.",
    ],
    after: [
      "Boil or chlorinate drinking water until local authorities declare municipal supply safe.",
      "Watch for displaced snakes, open manholes, and downed power lines in receding water.",
      "Disinfect flooded surfaces and avoid consuming damp or contaminated food.",
    ],
  },
  {
    id: "cyclone",
    name: "Cyclone",
    title: "Cyclone & High Gale Safety",
    subtitle: "Coastal storm surge, extreme winds & heavy squalls",
    icon: Wind,
    sourceLabel: "NDMA Official Guide",
    sourceUrl: "https://ndma.gov.in/Natural-Hazards/Cyclone",
    before: [
      "Track India Meteorological Department (IMD) cyclone warnings and evacuate coastal zones when advised.",
      "Trim dead tree branches near roofs and secure loose tin sheets, signage, and shutters.",
      "Charge power banks and keep battery-operated radio and emergency lighting ready.",
    ],
    during: [
      "Stay indoors away from glass windows; take shelter in the strongest interior room.",
      "Do NOT go outside during the calm 'eye' of the cyclone — severe winds resume abruptly from the opposite side.",
      "Unplug non-essential appliances and keep emergency contacts handy.",
    ],
    after: [
      "Wait for official all-clear announcements before leaving shelter.",
      "Stay clear of fallen electric poles, dangling cables, and damaged bridges.",
      "Report blocked roads or trapped persons to local emergency teams or ResQVoice AI.",
    ],
  },
  {
    id: "fire",
    name: "Fire",
    title: "Structural Fire & Wildfire Safety",
    subtitle: "Smoke inhalation, rapid flame spread & electrical fires",
    icon: Flame,
    sourceLabel: "NDMA Fire Safety",
    sourceUrl: "https://ndma.gov.in/Man-made-Hazards/Fire",
    before: [
      "Keep stairwells, corridors, and emergency exits completely unobstructed.",
      "Install and periodically test smoke alarms and keep ABC dry-chemical extinguishers accessible.",
      "Avoid overloading electrical extension boards and replace frayed wiring.",
    ],
    during: [
      "Alert everyone nearby, trigger fire alarms, and evacuate via stairs — NEVER use elevators.",
      "Crawl low under smoke to breathe cleaner air and cover nose/mouth with a damp cloth.",
      "Touch closed doors with the back of your hand before opening; if hot, use an alternate exit.",
      "If clothing catches fire: STOP, DROP, and ROLL.",
    ],
    after: [
      "Call 112 / 101 from a safe distance and never re-enter a burning building for belongings.",
      "Seek immediate medical evaluation for smoke inhalation or burns.",
      "Do not restore power until a qualified electrician inspects damaged wiring.",
    ],
  },
  {
    id: "landslide",
    name: "Landslide",
    title: "Landslide & Rockfall Safety",
    subtitle: "Hillslope instability, ghat road blockages & debris flow",
    icon: Mountain,
    sourceLabel: "NDMA Landslide Guide",
    sourceUrl: "https://ndma.gov.in/Natural-Hazards/Landslides",
    before: [
      "Watch for warning signs after heavy rain: new cracks on slopes, leaning trees/poles, or muddy springs.",
      "Avoid constructing or camping directly below steep, unstable hill cuts.",
    ],
    during: [
      "Evacuate immediately perpendicular to the landslide path if you hear rumbling or cracking sounds.",
      "Stay alert while driving through ghat sections during monsoon; avoid stopping near rock overhangs.",
      "If escape is impossible, curl into a tight ball and protect your head.",
    ],
    after: [
      "Stay away from the slide area as secondary debris flows often follow.",
      "Report damaged roads, trapped vehicles, or broken water/power lines to authorities.",
    ],
  },
  {
    id: "lightning",
    name: "Lightning",
    title: "Lightning & Thunderstorm Safety",
    subtitle: "Cloud-to-ground strikes & severe convective storms",
    icon: CloudLightning,
    sourceLabel: "NDMA Lightning Guide",
    sourceUrl: "https://ndma.gov.in/Natural-Hazards/Lightning",
    before: [
      "Monitor IMD / Damini lightning alerts before outdoor agricultural or travel activities.",
      "Follow the 30-30 rule: if thunder follows lightning within 30 seconds, seek indoor shelter immediately.",
    ],
    during: [
      "Take shelter inside a sturdy enclosed building or hard-topped metal vehicle (keep windows closed).",
      "NEVER shelter under isolated tall trees, open sheds, or near metal fences and water bodies.",
      "Unplug corded appliances and avoid using landline phones or plumbing taps during storms.",
    ],
    after: [
      "Wait at least 30 minutes after the last thunderclap before resuming outdoor work.",
      "A lightning strike victim does not carry an electrical charge — administer CPR/first aid immediately and call 112.",
    ],
  },
  {
    id: "heat",
    name: "Extreme Heat",
    title: "Heatwave & Extreme Heat Safety",
    subtitle: "Severe ambient temperatures, dehydration & heatstroke",
    icon: Sun,
    sourceLabel: "NDMA Heatwave Guide",
    sourceUrl: "https://ndma.gov.in/Natural-Hazards/Heat-Wave",
    before: [
      "Stock ORS packets, clean drinking water, and light loose cotton clothing.",
      "Schedule heavy outdoor labor before 10:00 AM or after 4:30 PM during heatwave alerts.",
    ],
    during: [
      "Drink water regularly even if not thirsty; use ORS, buttermilk, or lemon water.",
      "Cover your head with a hat, umbrella, or damp cloth when outdoors.",
      "Never leave children, elderly persons, or pets inside parked vehicles.",
    ],
    after: [
      "Watch for heatstroke signs (high body temperature, confusion, lack of sweating, fainting).",
      "Move affected persons to shade, cool with wet cloths/fanning, and seek emergency medical care via 112 / 108.",
    ],
  },
  {
    id: "rain",
    name: "Heavy Rain",
    title: "Heavy Rain & Urban Waterlogging",
    subtitle: "Cloudbursts, drain overflow & commuter disruption",
    icon: CloudRain,
    sourceLabel: "NDMA Urban Floods",
    sourceUrl: "https://ndma.gov.in/Natural-Hazards/Urban-Floods",
    before: [
      "Check local weather bulletins before commuting and keep power banks charged.",
      "Keep emergency food, clean water, and medicines accessible at home.",
    ],
    during: [
      "Avoid wading through flooded streets with hidden open manholes or energized poles.",
      "Do not park in subterranean basements prone to rapid waterlogging.",
      "Drive slowly with headlights on and avoid submerged underpasses.",
    ],
    after: [
      "Monitor municipal advisories for road closures and safe drinking water.",
      "Check walls and electrical panels for dampness before switching appliances back on.",
    ],
  },
  {
    id: "kit",
    name: "72-Hour Emergency Preparedness",
    title: "72-Hour Emergency Preparedness Kit",
    subtitle: "Essential family survival supplies for self-reliance during disasters",
    icon: BriefcaseMedical,
    sourceLabel: "NDMA Preparedness",
    sourceUrl: "https://ndma.gov.in/",
    before: [
      "Drinking water (at least 3 litres per person per day for 3 days) and non-perishable dry food.",
      "First-aid kit, 7-day supply of prescription medicines, ORS, and antiseptic.",
      "LED torch, spare batteries, whistle, power bank, and battery-powered radio.",
      "Waterproof pouch with ID copies, cash, emergency phone numbers, and local shelter map.",
    ],
    during: [
      "Grab your pre-packed go-bag immediately if an evacuation order is issued.",
      "Keep family members together and conserve phone battery by using SMS/low-power mode.",
    ],
    after: [
      "Replenish used water, food, and expired medicines every 6 months.",
      "Review and update family emergency contact cards after every drill or incident.",
    ],
  },
];

export default function SafetyGuide() {
  const [selectedId, setSelectedId] = useState("earthquake");
  const active = GUIDES.find((g) => g.id === selectedId) || GUIDES[0];
  const ActiveIcon = active.icon;

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-6 py-8 space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#172033]">
          Disaster Safety Guide
        </h1>
        <p className="text-xs sm:text-sm text-[#475569] mt-1">
          Actionable Before, During, and After disaster protocols aligned with
          National Disaster Management Authority (NDMA India) guidance.
        </p>
      </div>

      {/* Category Selector Grid (Screenshot 2) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-3">
        {GUIDES.map((g) => {
          const Icon = g.icon;
          const isSelected = g.id === selectedId;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelectedId(g.id)}
              className={`p-3 rounded-2xl border text-center flex flex-col items-center justify-center gap-2 transition-all ${
                isSelected
                  ? "bg-[#EEF2FF] border-[#5278E8] shadow-sm"
                  : "bg-white border-[#E5EAF2] hover:border-[#5278E8]/50"
              }`}
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  isSelected
                    ? "bg-[#5278E8] text-white"
                    : "bg-[#F8FAFC] text-[#475569]"
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span
                className={`text-xs font-bold leading-tight ${
                  isSelected ? "text-[#5278E8]" : "text-[#172033]"
                }`}
              >
                {g.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Detail Card */}
      <div className="rqv-card p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E5EAF2]">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#5278E8] text-white flex items-center justify-center shrink-0">
              <ActiveIcon className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display font-extrabold text-xl text-[#172033]">
                  {active.title}
                </h2>
                <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                  NDMA PROTOCOL
                </span>
              </div>
              <p className="text-xs text-[#475569] mt-0.5">{active.subtitle}</p>
            </div>
          </div>

          <a
            href={active.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rqv-btn-outline !py-2 !px-3.5 !text-xs"
          >
            {active.sourceLabel}
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Before / During / After 3 Distinct Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* BEFORE */}
          <div className="rounded-2xl p-5 bg-[#F8FAFC] border border-[#E5EAF2] space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#EEF2FF] text-[#5278E8] font-bold text-xs flex items-center justify-center">
                1
              </span>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#172033]">
                BEFORE: PREVENTION & PREPAREDNESS
              </h3>
            </div>
            <ul className="space-y-3">
              {active.before.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-xs text-[#172033] leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-[#5278E8] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* DURING */}
          <div className="rounded-2xl p-5 bg-amber-50/70 border border-amber-200 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-amber-200/80 text-amber-900 font-bold text-xs flex items-center justify-center">
                2
              </span>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#172033]">
                DURING: IMMEDIATE LIFE SAFETY ACTION
              </h3>
            </div>
            <ul className="space-y-3">
              {active.during.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-xs text-[#172033] leading-relaxed">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* AFTER */}
          <div className="rounded-2xl p-5 bg-[#ECFDF5]/70 border border-[#20A477]/30 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#20A477]/20 text-[#20A477] font-bold text-xs flex items-center justify-center">
                3
              </span>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#172033]">
                AFTER: RECOVERY & RELIEF
              </h3>
            </div>
            <ul className="space-y-3">
              {active.after.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-xs text-[#172033] leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-[#20A477] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
