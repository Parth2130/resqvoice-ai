import { useState } from "react";
import { CheckCircle2, Mail, MessageSquare, Phone, Send, Shield } from "lucide-react";
import { submitContactForm } from "../services/incidentService";

export default function Contact() {
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    subject: "",
    message_type: "inquiry",
    message: "",
  });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    setSent(false);
    setBusy(true);
    try {
      await submitContactForm(form);
      setSent(true);
      setForm({ full_name: "", email: "", subject: "", message_type: "inquiry", message: "" });
    } catch (e2) {
      setErr(e2?.response?.data?.detail || "Could not submit message. Please verify all fields.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-8">
      <div className="space-y-2">
        <span className="inline-block px-3 py-1 rounded-full bg-[#EBF4FC] text-[#1E73BE] text-xs font-bold">
          CONTACT & FEEDBACK
        </span>
        <h1 className="font-display font-extrabold text-3xl text-[#123B66]">
          Contact ResQVoice AI Project Team
        </h1>
        <p className="text-sm text-[#718096]">
          For non-emergency platform inquiries, technical support, or civic feedback.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rqv-card p-6 space-y-4">
          <h2 className="font-bold text-lg text-[#123B66] flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-[#1E73BE]" /> Send Message or Platform Feedback
          </h2>

          {sent && (
            <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#239B77]/30 text-xs text-[#239B77] font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> Your message has been saved to the ResQVoice AI database.
            </div>
          )}
          {err && (
            <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#E63946]/30 text-xs text-[#E63946] font-semibold">
              {err}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#123B66] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#1E73BE]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#123B66] mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#1E73BE]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#123B66] mb-1">Topic *</label>
                <select
                  value={form.message_type}
                  onChange={(e) => setForm({ ...form, message_type: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm bg-white focus:outline-none focus:border-[#1E73BE]"
                >
                  <option value="inquiry">General Inquiry</option>
                  <option value="feedback">User Feedback</option>
                  <option value="technical">Technical Support</option>
                  <option value="partnership">Civic / NGO Coordination</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#123B66] mb-1">Subject *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#1E73BE]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#123B66] mb-1">Message / Feedback *</label>
              <textarea
                rows={4}
                required
                minLength={10}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Share your feedback, question, or integration request..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#1E73BE]"
              />
            </div>

            <button type="submit" disabled={busy} className="rqv-btn-primary">
              <Send className="w-4 h-4" />
              {busy ? "Sending..." : "Submit Message"}
            </button>
          </form>
        </div>

        <div className="space-y-4">
          <div className="rqv-card p-5 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-[#123B66]">
              <Shield className="w-4 h-4 text-[#1E73BE]" /> Project Information
            </div>
            <p className="text-xs text-[#718096] leading-relaxed">
              ResQVoice AI is an open-architecture civic emergency reporting and coordination prototype
              built with FastAPI, React, Leaflet, PostgreSQL, Firebase Auth, and Google Gemini AI.
            </p>
            <div className="pt-2 border-t border-[#E2E8F0] space-y-2 text-xs text-[#263445]">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#1E73BE]" /> support@resqvoice.example.org
              </div>
              <div className="flex items-center gap-2 text-[#E63946] font-bold">
                <Phone className="w-4 h-4" /> Active Emergency (India): Dial 112
              </div>
            </div>
          </div>

          <div className="rqv-card p-5 bg-[#FEF2F2] border-[#E63946]/30 text-xs text-[#263445] space-y-2">
            <div className="font-bold text-[#E63946]">Important Reminder</div>
            <p>
              Do NOT use this contact form to report an active emergency. Use the{" "}
              <strong>Report Emergency</strong> portal or dial <strong>112</strong> directly.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
