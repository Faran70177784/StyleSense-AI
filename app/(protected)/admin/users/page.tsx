"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  QrCode,
  Search,
  Shield,
  ShieldOff,
  UserCheck,
  UserX,
} from "lucide-react";

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  status: "active" | "suspended";
  analysisCount: number;
  barberCardCount: number;
  createdAt: string;
}

interface PublicQrRow {
  id: string;
  title: string;
  hairstyleName: string;
  shareTokenPreview: string;
  ownerEmail: string;
  sharedAt: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [publicQrCards, setPublicQrCards] = useState<PublicQrRow[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search.trim()) params.set("search", search.trim());
      const res = await fetch(`/api/admin/users?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to load users.");
      setUsers(json.users ?? []);
      setPublicQrCards(json.publicQrCards ?? []);
      setTotalPages(json.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchUsers();
    }, 150);
    return () => clearTimeout(t);
  }, [fetchUsers]);

  async function updateUser(
    userId: string,
    patch: { role?: "user" | "admin"; status?: "active" | "suspended" }
  ) {
    setNotice("");
    setError("");
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...patch }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Unable to update user.");
      return;
    }
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId ? { ...u, role: json.user.role, status: json.user.status } : u
      )
    );
    setNotice(`Updated ${json.user.email} (role=${json.user.role}, status=${json.user.status}).`);
  }

  async function revokeQrCard(cardId: string, title: string) {
    setNotice("");
    setError("");
    const res = await fetch(`/api/admin/barber-cards/${encodeURIComponent(cardId)}/revoke`, {
      method: "POST",
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Unable to revoke shared QR card.");
      return;
    }
    setPublicQrCards((prev) => prev.filter((c) => c.id !== cardId));
    setNotice(`Revoked public QR share link for "${title}".`);
  }

  return (
    <div className="space-y-6">
      {/* User Directory */}
      <section className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#20211F]">
              User Governance Directory
            </h2>
            <p className="text-xs text-[#5F5E57]">
              Self-demotion and last-admin lock protection are strictly enforced server-side.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F5E57]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name or email..."
              className="w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] py-2 pl-9 pr-3 text-xs text-[#20211F]"
            />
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
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-[20vh] items-center justify-center gap-2 text-sm text-[#5F5E57]">
            <Loader2 className="h-5 w-5 animate-spin text-[#565C4B]" aria-hidden="true" />
            Loading users...
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E7E3DA] text-[10px] uppercase tracking-wider text-[#5F5E57]">
                  <th className="py-2.5 pr-3">User</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Analyses / Cards</th>
                  <th className="py-2.5 pl-3 text-right">Governance Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E3DA]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-[#20211F]">{u.name}</p>
                      <p className="font-mono text-[11px] text-[#5F5E57]">{u.email}</p>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          u.role === "admin"
                            ? "bg-[#B69A70]/25 text-[#6C5839] dark:text-[#E5CFA9]"
                            : "bg-[#F7F5F0] text-[#5F5E57]"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          u.status === "suspended"
                            ? "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300"
                            : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-[#5F5E57]">
                      {u.analysisCount} / {u.barberCardCount}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateUser(u.id, { role: u.role === "admin" ? "user" : "admin" })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E7E3DA] bg-[#FCFBF8] px-2.5 py-1 text-[11px] font-semibold text-[#20211F] hover:border-[#B69A70]"
                        >
                          <Shield className="h-3 w-3" aria-hidden="true" />
                          {u.role === "admin" ? "Demote" : "Make Admin"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateUser(u.id, {
                              status: u.status === "suspended" ? "active" : "suspended",
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E7E3DA] bg-[#FCFBF8] px-2.5 py-1 text-[11px] font-semibold text-[#20211F] hover:border-[#B69A70]"
                        >
                          {u.status === "suspended" ? (
                            <>
                              <UserCheck className="h-3 w-3" aria-hidden="true" />
                              Activate
                            </>
                          ) : (
                            <>
                              <UserX className="h-3 w-3" aria-hidden="true" />
                              Suspend
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between text-xs text-[#5F5E57]">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[#E7E3DA] px-3 py-1 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-[#E7E3DA] px-3 py-1 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Public QR Barber Card Moderation */}
      <section className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <QrCode className="h-5 w-5 text-[#565C4B]" aria-hidden="true" />
          <h2 className="font-display text-2xl font-semibold text-[#20211F]">
            Active Public QR Barber Cards ({publicQrCards.length})
          </h2>
        </div>
        <p className="mt-1 text-xs text-[#5F5E57]">
          Revoke any public share token instantly. Private user photographs are never displayed here.
        </p>

        {publicQrCards.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-[#E7E3DA] p-5 text-center text-xs text-[#5F5E57]">
            No active public QR Barber Cards at this time.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {publicQrCards.map((card) => (
              <div
                key={card.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-semibold text-[#20211F]">{card.title}</p>
                  <p className="font-mono text-[11px] text-[#5F5E57]">
                    Owner: {card.ownerEmail} · Token: {card.shareTokenPreview}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => revokeQrCard(card.id, card.title)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
                >
                  <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                  Revoke Share Link
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
