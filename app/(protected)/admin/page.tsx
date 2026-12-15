"use client";

import { useEffect, useState } from "react";
import { ShieldAlert, Trash2, MessageSquare, Scissors, Loader2 } from "lucide-react";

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
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
        Verifying administrator access...
      </div>
    );
  }

  if (forbidden) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-amber-700" />
        <h1 className="mt-3 text-lg font-bold text-amber-950">Administrator Access Required</h1>
        <p className="mt-1 text-xs text-amber-900">
          Your account does not have the server-side <code>admin</code> role. Role assignment is
          enforced strictly in the database and cannot be elevated from the browser.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Administrator Console</h1>
        <p className="mt-1 text-xs text-slate-500">
          Protected by server-side role verification (<code>role === &quot;admin&quot;</code>).
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <Scissors className="h-4 w-4 text-teal-700" />
          <h2 className="text-base font-bold text-slate-900">
            Style Catalogue ({styles.length} entries)
          </h2>
        </div>
        <div className="mt-4 divide-y divide-slate-100 text-xs">
          {styles.map((s) => (
            <div key={s._id} className="flex items-center justify-between py-2.5">
              <div>
                <p className="font-semibold text-slate-900">{s.name}</p>
                <p className="text-slate-500">
                  {s.slug} · {s.category} · {s.maintenanceLevel} upkeep
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteStyle(s._id)}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-teal-700" />
            <h2 className="text-base font-bold text-slate-900">
              Contact Messages ({messages.length})
            </h2>
          </div>
          {messages.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">No contact submissions yet.</p>
          ) : (
            <div className="mt-3 space-y-3 text-xs">
              {messages.map((m) => (
                <div key={m._id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <p className="font-bold text-slate-900">{m.subject}</p>
                  <p className="text-slate-500">
                    {m.name} ({m.email})
                  </p>
                  <p className="mt-1.5 text-slate-700">{m.message}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-bold text-slate-900">
            User Accuracy Feedback ({feedback.length})
          </h2>
          {feedback.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">No feedback submitted yet.</p>
          ) : (
            <div className="mt-3 space-y-3 text-xs">
              {feedback.map((f) => (
                <div key={f._id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <p className="font-bold text-slate-900">
                    {f.targetType} · {f.wasAccurate ? "Helpful" : "Needs adjustment"}
                  </p>
                  {f.comment && <p className="mt-1 text-slate-700">{f.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
