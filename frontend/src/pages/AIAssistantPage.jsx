import { useEffect, useState } from "react";
import { AlertTriangle, Bot, Loader2, Send } from "lucide-react";
import { getAIStatus, sendSafetyAssistantMessage } from "../services/aiService";

const PROMPTS = [
  "What should I do before, during, and after a flood?",
  "Prepare a 72-hour household emergency checklist",
  "How do I report an incident in Marathi or Hindi on ResQVoice AI?",
  "Safety steps during an earthquake in a multi-storey building",
];

export default function AIAssistantPage() {
  const [aiStatus, setAiStatus] = useState(null);
  const [language, setLanguage] = useState("en");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Welcome to the ResQVoice AI Safety Assistant. Ask me any preparedness, disaster prevention, or platform guidance question in English, Hindi, or Marathi.",
    },
  ]);

  useEffect(() => {
    getAIStatus().then(setAiStatus).catch(() => setAiStatus(null));
  }, []);

  const handleSend = async (override) => {
    const q = (override ?? input).trim();
    if (!q || loading) return;
    const next = [...messages, { role: "user", content: q }];
    setMessages(next);
    if (!override) setInput("");
    setLoading(true);
    try {
      const res = await sendSafetyAssistantMessage({
        message: q,
        language,
        history: next.slice(-8),
      });
      if (res.status === "completed" && res.reply) {
        setMessages((prev) => [...prev, { role: "assistant", content: res.reply }]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            isError: true,
            content:
              res.error ||
              "Gemini AI is currently unavailable (missing or invalid GEMINI_API_KEY).",
          },
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          isError: true,
          content: err?.response?.data?.detail || "Failed to contact AI backend.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-6 py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#172033]">
            AI Safety Assistant
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] mt-1">
            Server-side Gemini guidance for disaster preparedness, survival steps,
            and multilingual reporting support.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`text-xs font-bold px-3 py-1 rounded-full ${
              aiStatus?.gemini_configured
                ? "bg-[#ECFDF5] text-[#20A477]"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {aiStatus?.gemini_configured
              ? `Gemini Active (${aiStatus.model})`
              : "Gemini API Key Not Configured"}
          </span>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="text-xs px-3 py-1.5 rounded-xl border border-[#E5EAF2] bg-white font-semibold"
          >
            <option value="en">English</option>
            <option value="hi">Hindi (हिन्दी)</option>
            <option value="mr">Marathi (मराठी)</option>
          </select>
        </div>
      </div>

      <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#E92335]/30 text-xs text-[#E92335] font-medium flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>
          This AI assistant cannot dispatch emergency services or contact 112 on your
          behalf. In an immediate life-threatening emergency, dial <strong>112</strong> directly.
        </span>
      </div>

      <div className="rqv-card overflow-hidden flex flex-col h-[520px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F8FAFC]">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "bg-[#5278E8] text-white"
                    : m.isError
                    ? "bg-[#FEF2F2] border border-[#DC3545]/30 text-[#DC3545]"
                    : "bg-white border border-[#E5EAF2] text-[#172033]"
                }`}
              >
                {m.role === "assistant" && (
                  <div className="flex items-center gap-1.5 text-[11px] font-bold mb-1 opacity-75">
                    <Bot className="w-3.5 h-3.5" /> ResQVoice AI Assistant
                  </div>
                )}
                {m.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-[#475569]">
              <Loader2 className="w-4 h-4 animate-spin text-[#5278E8]" />
              <span>Generating preparedness response...</span>
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 bg-white border-t border-[#E5EAF2] flex flex-wrap gap-2">
          {PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => handleSend(p)}
              className="text-xs px-3 py-1 rounded-full bg-[#EFF6FF] text-[#5278E8] hover:bg-[#DBEAFE]"
            >
              {p}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-3 bg-white border-t border-[#E5EAF2] flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about disaster safety, 72-hour kits, or reporting..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-[#E5EAF2] text-sm focus:outline-none focus:border-[#5278E8]"
          />
          <button type="submit" disabled={loading || !input.trim()} className="rqv-btn-primary">
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
