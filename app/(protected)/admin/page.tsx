"use client";

import { useEffect, useState } from "react";
import { Loader2, MessageSquare, Scissors, ShieldAlert, Trash2 } from "lucide-react";

interface AdminStyle {
  _id: string;
  slug: string;
  name: string;
  category: string;
  maintenanceLevel: string;
}

interface AdminFeedback {
  _id: string;
  targetType: string;
  wasAccurate: boolean;
  comment?: string;
  createdAt: string;
}

interface AdminContact {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export default function AdminPage() {
  const [styles, setStyles] = useState<AdminStyle[]>([]);
  const [feedback, setFeedback] = useState<AdminFeedback[]>([]);
  const [messages, setMessages] = useState<AdminContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");

  async function loadAdminData() {
    setLoading(true);
    setError("");
    try {
      const [stylesRes, inboxRes] = await Promise.all([
        fetch("/api/admin/styles"),
        fetch("/api/admin/messages"),
      ]);
      if (stylesRes.status === 403 || inboxRes.status === 403) {
        setForbidden(true);
        setLoading(false);
        return;
      }
      if (!stylesRes.ok || !inboxRes.ok) {
        throw new Error("Unable to load administrator data.");
      }
      const stylesData = await stylesRes.json();
      const inboxData = await inboxRes.json();
      setStyles(stylesData.styles || []);
      setFeedback(inboxData.feedback || []);
      setMessages(inboxData.messages || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Admin panel error.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  async function handleDeleteStyle(id: string) {
    const res = await fetch(`/api/admin/styles?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setStyles((prev) => prev.filter((s) => s._id !== id));
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-[#77766F]">
        <Loader2 className="h-5 w-5 animate-spin text-[#737A66]" aria-hidden="true" />
        Verifying administrator access...
      </div>
    );
  }

  if (forbidden) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-[#B69A70]/50 bg-white p-8 text-center shadow-xs">
        <ShieldAlert className="mx-auto h-8 w-8 text-[#B69A70]" aria-hidden="true" />
        <h1 className="font-display mt-3 text-2xl font-semibold text-[#20211F]">
          Administrator Access Required
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#77766F]">
          Your account does not have the server-side <code>admin</code> role. Role assignment is
          enforced strictly in the database and cannot be elevated from the browser.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#77766F]">
          System Administration
        </p>
        <h1 className="font-display mt-1 text-3xl font-semibold text-[#20211F]">
          Administrator Console
        </h1>
        <p className="mt-1 text-xs text-[#77766F]">
          Protected by server-side role verification (<code>role === &quot;admin&quot;</code>).
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      <section className="rounded-2xl border border-[#E7E3DA] bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <Scissors className="h-4 w-4 text-[#737A66]" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold text-[#20211F]">
            Style Catalogue ({styles.length} entries)
          </h2>
        </div>
        <div className="mt-4 divide-y divide-[#E7E3DA]/60 text-xs">
          {styles.map((s) => (
            <div key={s._id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-semibold text-[#20211F]">{s.name}</p>
                <p className="text-[#77766F]">
                  {s.slug} · {s.category} · {s.maintenanceLevel} upkeep
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteStyle(s._id)}
                className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1 text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete
              </button>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-[#E7E3DA] bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[#737A66]" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold text-[#20211F]">
              Contact Messages ({messages.length})
            </h2>
          </div>
          {messages.length === 0 ? (
            <p className="mt-3 text-xs text-[#77766F]">No contact submissions yet.</p>
          ) : (
            <div className="mt-3 space-y-3 text-xs">
              {messages.map((m) => (
                <div
                  key={m._id}
                  className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] p-3.5"
                >
                  <p className="font-semibold text-[#20211F]">{m.subject}</p>
                  <p className="text-[#77766F]">
                    {m.name} ({m.email})
                  </p>
                  <p className="mt-1.5 text-[#20211F]">{m.message}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#E7E3DA] bg-white p-6 shadow-xs">
          <h2 className="font-display text-xl font-semibold text-[#20211F]">
            User Accuracy Feedback ({feedback.length})
          </h2>
          {feedback.length === 0 ? (
            <p className="mt-3 text-xs text-[#77766F]">No feedback submitted yet.</p>
          ) : (
            <div className="mt-3 space-y-3 text-xs">
              {feedback.map((f) => (
                <div
                  key={f._id}
                  className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] p-3.5"
                >
                  <p className="font-semibold text-[#20211F]">
                    {f.targetType} · {f.wasAccurate ? "Helpful" : "Needs adjustment"}
                  </p>
                  {f.comment && <p className="mt-1 text-[#77766F]">{f.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
