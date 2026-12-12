import { useState } from "react";
import { AlertCircle, Bot, Loader2, Send, X } from "lucide-react";
import { sendSafetyAssistantMessage } from "../../services/aiService";

const SUGGESTED_QUESTIONS = [
  "What should I pack in a 72-hour emergency kit?",
  "What should I do during an earthquake indoors?",
  "How do I report a flood emergency in Marathi or Hindi?",
  "Safety steps before a cyclone makes landfall",
];

export default function AIAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState("en");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I am the ResQVoice AI Safety Assistant. Ask me about disaster preparedness, Before/During/After safety steps, or how to submit a report. Note: I cannot contact emergency services directly — dial 112 in immediate danger.",
    },
  ]);

  const sendMessage = async (textOverride) => {
    const query = (textOverride ?? input).trim();
    if (!query || loading) return;

    const nextHistory = [...messages, { role: "user", content: query }];
    setMessages(nextHistory);
    if (!textOverride) setInput("");
    setLoading(true);

    try {
      const res = await sendSafetyAssistantMessage({
        message: query,
        language,
        history: nextHistory.slice(-6),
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
              "Gemini AI Safety Assistant is currently unavailable on the server. Please check GEMINI_API_KEY configuration or browse the Safety Guide page.",
          },
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          isError: true,
          content:
            err?.response?.data?.detail ||
            "Unable to reach the AI backend right now. In an emergency, dial 112 directly.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#5278E8] hover:bg-[#4165D6] text-white font-semibold text-sm shadow-soft transition-all border border-[#60A5FA]/40"
        >
          <Bot className="w-5 h-5" />
          <span>AI Safety Assistant</span>
        </button>
      ) : (
        <div className="w-[340px] sm:w-[390px] bg-white border border-[#E5EAF2] rounded-2xl shadow-soft flex flex-col overflow-hidden max-h-[540px]">
          <div className="bg-[#5278E8] text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5" />
              <div>
                <div className="text-sm font-bold leading-tight">AI Safety Assistant</div>
                <div className="text-[11px] text-white/80">Preparedness & Guidance</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                aria-label="Assistant Language"
                className="text-xs bg-white/15 text-white border border-white/30 rounded-lg px-2 py-1 focus:outline-none"
              >
                <option value="en" className="text-[#172033]">English</option>
                <option value="hi" className="text-[#172033]">Hindi</option>
                <option value="mr" className="text-[#172033]">Marathi</option>
              </select>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Safety Assistant"
                className="p-1 rounded-lg hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="bg-[#FEF2F2] border-b border-[#E92335]/20 px-3 py-1.5 text-[11px] text-[#E92335] font-medium flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Cannot dispatch emergency services. Dial 112 in immediate danger.</span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-[#F8FAFC]">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-[#5278E8] text-white"
                      : m.isError
                      ? "bg-[#FEF2F2] border border-[#DC3545]/30 text-[#DC3545]"
                      : "bg-white border border-[#E5EAF2] text-[#172033]"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#475569] px-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5278E8]" />
                <span>Consulting Gemini AI...</span>
              </div>
            )}
          </div>

          <div className="px-3 py-2 bg-white border-t border-[#E5EAF2] flex flex-wrap gap-1.5">
            {SUGGESTED_QUESTIONS.slice(0, 2).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="text-[11px] px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#5278E8] hover:bg-[#DBEAFE] truncate max-w-full"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-2.5 bg-white border-t border-[#E5EAF2] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask safety or reporting question..."
              className="flex-1 text-xs px-3 py-2 rounded-xl border border-[#E5EAF2] focus:outline-none focus:border-[#5278E8]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2 rounded-xl bg-[#5278E8] text-white hover:bg-[#4165D6] disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
