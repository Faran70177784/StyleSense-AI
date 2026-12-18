"use client";

import { useState } from "react";
import { Mail, CheckCircle2, AlertCircle, Send } from "lucide-react";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send your message. Please check the fields and retry.");
        return;
      }
      setSubmittedId(data.id || "saved");
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch {
      setError("Network error while submitting your message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#20211F]">
      <PublicHeader />

      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-[#E7E3DA] bg-white p-6 shadow-xs sm:p-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#B69A70]/40 bg-[#242521] text-[#B69A70]">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B69A70]">
                Get in Touch
              </p>
              <h1 className="font-display text-3xl font-semibold text-[#20211F]">Contact Us</h1>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#5F5E57]">
            Questions, privacy requests, or technical feedback about StyleSense AI. Submissions are
            validated and stored securely in MongoDB for review.
          </p>

          {submittedId ? (
            <div
              role="status"
              className="mt-6 rounded-2xl border border-[#3E6B52]/30 bg-[#3E6B52]/5 p-5"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#3E6B52]" />
                <div>
                  <h2 className="text-sm font-semibold text-[#20211F]">Message Saved</h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#5F5E57]">
                    Thank you for reaching out. Your inquiry has been recorded securely for review.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedId(null)}
                    className="mt-3 text-xs font-semibold text-[#20211F] underline decoration-[#B69A70]"
                  >
                    Send another message
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-[#9E3F3B]/30 bg-[#9E3F3B]/5 p-3.5 text-xs text-[#9E3F3B]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold text-[#20211F]"
                  >
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#E7E3DA] bg-white px-3.5 text-sm text-[#20211F] focus:border-[#B69A70] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-semibold text-[#20211F]"
                  >
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#E7E3DA] bg-white px-3.5 text-sm text-[#20211F] focus:border-[#B69A70] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="block text-xs font-semibold text-[#20211F]"
                >
                  Subject
                </label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Privacy question, bug report, or feature feedback"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#E7E3DA] bg-white px-3.5 text-sm text-[#20211F] focus:border-[#B69A70] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-semibold text-[#20211F]"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help?"
                  className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-white px-3.5 py-2.5 text-sm text-[#20211F] focus:border-[#B69A70] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#242521] px-6 text-sm font-semibold text-white transition hover:bg-[#32342E] disabled:opacity-60 sm:w-auto"
              >
                <Send className="h-4 w-4 text-[#B69A70]" />
                {submitting ? "Sending..." : "Send Message"}
              </button>
            </form>
          )}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
