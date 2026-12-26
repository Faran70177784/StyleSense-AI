"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, Loader2, QrCode, ShieldOff } from "lucide-react";

interface ModeratedCard {
  id: string;
  title: string;
  hairstyleName: string;
  beardStyleName: string;
  mustacheStyleName: string | null;
  specPreview: string;
  shareToken: string;
  shareTokenPreview: string;
  ownerEmail: string;
  sharedAt: string;
}

export default function AdminModerationPage() {
  const [cards, setCards] = useState<ModeratedCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/barber-cards", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to load QR moderation queue.");
      setCards(json.cards ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load queue.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  async function handleRevoke(id: string, title: string) {
    setNotice("");
    setError("");
    const res = await fetch(`/api/admin/barber-cards/${encodeURIComponent(id)}/revoke`, {
      method: "POST",
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Unable to revoke public QR link.");
      return;
    }
    setCards((prev) => prev.filter((c) => c.id !== id));
    setNotice(`Revoked public QR link for "${title}". Public /card/[shareToken] now returns 404.`);
  }

  return (
    <section className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <QrCode className="h-5 w-5 text-[#565C4B]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#20211F]">
              Public QR Link Moderation Queue ({cards.length})
            </h2>
            <p className="text-xs text-[#5F5E57]">
              Inspect non-PII haircut/beard specs on active public Barber Cards and revoke any share link instantly.
            </p>
          </div>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[25vh] items-center justify-center gap-2 text-sm text-[#5F5E57]">
          <Loader2 className="h-5 w-5 animate-spin text-[#565C4B]" aria-hidden="true" />
          Loading active public QR cards...
        </div>
      ) : cards.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-[#E7E3DA] p-8 text-center text-xs text-[#5F5E57]">
          No active public QR Barber Cards right now.
        </p>
      ) : (
        <div className="mt-5 space-y-3">
          {cards.map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-4 lg:flex-row lg:items-center"
            >
              <div className="space-y-1 text-xs">
                <p className="font-display text-lg font-semibold text-[#20211F]">{c.title}</p>
                <p className="text-[#5F5E57]">
                  Specs: <span className="font-medium text-[#20211F]">{c.specPreview}</span> · Beard:{" "}
                  {c.beardStyleName}
                  {c.mustacheStyleName ? ` · Mustache: ${c.mustacheStyleName}` : ""}
                </p>
                <p className="font-mono text-[11px] text-[#5F5E57]">
                  Owner: {c.ownerEmail} · Token: {c.shareTokenPreview} · Shared:{" "}
                  {new Date(c.sharedAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Link
                  href={`/card/${encodeURIComponent(c.shareToken)}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E3DA] bg-white px-3.5 py-2 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
                >
                  Open Public Card
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => handleRevoke(c.id, c.title)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
                >
                  <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                  Revoke Public Link
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
