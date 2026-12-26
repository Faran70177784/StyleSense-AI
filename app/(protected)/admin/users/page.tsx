"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  Loader2,
  RotateCcw,
  Search,
  Shield,
  ShieldOff,
  UserCheck,
  UserX,
  X,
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

interface UserInspectorData {
  user: {
    id: string;
    name: string;
    email: string;
    role: "user" | "admin";
    status: "active" | "suspended";
    photoConsentAccepted: boolean;
    createdAt: string;
  };
  metrics: {
    analysisCount: number;
    barberCardCount: number;
    tryOnCount: number;
    assistantThreadsCount: number;
    activeQrCount: number;
  };
  quotasToday: {
    tryOn: { used: number; limit: number; remaining: number };
    assistant: { used: number; limit: number; remaining: number };
  };
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "analyses">("newest");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [inspector, setInspector] = useState<UserInspectorData | null>(null);
  const [inspectorLoading, setInspectorLoading] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
        sort: sortBy,
      });
      if (search.trim()) params.set("search", search.trim());
      if (roleFilter) params.set("role", roleFilter);
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/admin/users?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to load users.");
      setUsers(json.users ?? []);
      setTotalPages(json.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, statusFilter, sortBy]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchUsers();
    }, 150);
    return () => clearTimeout(t);
  }, [fetchUsers]);

  async function openInspector(userId: string) {
    setInspectorLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to inspect user.");
      setInspector(json as UserInspectorData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Inspector failed.");
    } finally {
      setInspectorLoading(false);
    }
  }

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
    if (inspector?.user.id === userId) {
      setInspector((prev) =>
        prev
          ? {
              ...prev,
              user: { ...prev.user, role: json.user.role, status: json.user.status },
            }
          : prev
      );
    }
    setNotice(`Updated ${json.user.email} (role=${json.user.role}, status=${json.user.status}).`);
  }

  async function runSupportAction(userId: string, action: "reset_quota" | "revoke_all_qr") {
    setNotice("");
    setError("");
    const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Support action failed.");
      return;
    }
    setNotice(
      action === "reset_quota"
        ? `Reset today's quota buckets (${json.clearedCount} cleared) and logged to Audit Trail.`
        : `Revoked ${json.revokedCount} active public QR link(s) and logged to Audit Trail.`
    );
    await openInspector(userId);
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#20211F]">
              Enterprise User &amp; Access Governance
            </h2>
            <p className="text-xs text-[#5F5E57]">
              Click any user row to open the Inspector Drawer. Self-demotion &amp; last-admin lock are enforced server-side.
            </p>
          </div>
          <a
            href="/api/admin/users?format=csv"
            download="stylesense-users.csv"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
          >
            <Download className="h-3.5 w-3.5 text-[#565C4B]" aria-hidden="true" />
            Export Users CSV
          </a>
        </div>

        {/* Filters */}
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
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
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs text-[#20211F]"
          >
            <option value="">All Roles</option>
            <option value="admin">Admin</option>
            <option value="user">User</option>
          </select>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs text-[#20211F]"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
          <select
            aria-label="Sort users"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "newest" | "analyses")}
            className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs text-[#20211F]"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="analyses">Sort: Most Analyses</option>
          </select>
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
            Loading user directory...
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[660px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E7E3DA] text-[10px] uppercase tracking-wider text-[#5F5E57]">
                  <th className="py-2.5 pr-3">User</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Analyses / Cards</th>
                  <th className="py-2.5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E3DA]">
                {users.map((u) => (
                  <tr
                    key={u.id}
                    className="transition hover:bg-[#FCFBF8] dark:hover:bg-[#232520]/60"
                  >
                    <td className="py-3 pr-3">
                      <button
                        type="button"
                        onClick={() => openInspector(u.id)}
                        data-inspect-user={u.email}
                        className="text-left hover:underline"
                      >
                        <p className="font-semibold text-[#20211F]">{u.name}</p>
                        <p className="font-mono text-[11px] text-[#5F5E57]">{u.email}</p>
                      </button>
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
                      <button
                        type="button"
                        onClick={() => openInspector(u.id)}
                        className="rounded-lg border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-1.5 text-[11px] font-semibold text-[#20211F] hover:border-[#B69A70]"
                      >
                        Inspect
                      </button>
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

      {/* Slide-Over User Inspector Drawer */}
      {(inspector || inspectorLoading) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="User Inspector Drawer"
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
        >
          <div className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-[#E7E3DA] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5F5E57]">
                  User Inspector
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#20211F]">
                  {inspector?.user.name || "Loading..."}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspector(null)}
                aria-label="Close User Inspector"
                className="rounded-lg p-1.5 text-[#5F5E57] hover:text-[#20211F]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {inspectorLoading || !inspector ? (
              <div className="flex flex-1 items-center justify-center gap-2 text-xs text-[#5F5E57]">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading user metrics...
              </div>
            ) : (
              <div className="mt-5 space-y-5 text-xs">
                <div className="rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-4 space-y-1">
                  <p className="font-mono text-[#20211F]">{inspector.user.email}</p>
                  <p className="text-[#5F5E57]">
                    Role: <strong className="uppercase text-[#20211F]">{inspector.user.role}</strong> ·
                    Status:{" "}
                    <strong className="uppercase text-[#20211F]">{inspector.user.status}</strong>
                  </p>
                  <p className="text-[#5F5E57]">
                    Joined: {new Date(inspector.user.createdAt).toLocaleDateString()}
                  </p>
                </div>

                {/* Counts */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] p-3">
                    <p className="text-[10px] uppercase text-[#5F5E57]">Analyses</p>
                    <p className="font-display text-2xl font-semibold text-[#20211F]">
                      {inspector.metrics.analysisCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] p-3">
                    <p className="text-[10px] uppercase text-[#5F5E57]">Barber Cards</p>
                    <p className="font-display text-2xl font-semibold text-[#20211F]">
                      {inspector.metrics.barberCardCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] p-3">
                    <p className="text-[10px] uppercase text-[#5F5E57]">Today Try-On Quota</p>
                    <p className="font-mono text-sm font-semibold text-[#20211F]">
                      {inspector.quotasToday.tryOn.used} / {inspector.quotasToday.tryOn.limit}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] p-3">
                    <p className="text-[10px] uppercase text-[#5F5E57]">Today Stylist Quota</p>
                    <p className="font-mono text-sm font-semibold text-[#20211F]">
                      {inspector.quotasToday.assistant.used} / {inspector.quotasToday.assistant.limit}
                    </p>
                  </div>
                </div>

                {/* Governance & Support Actions */}
                <div className="space-y-2 border-t border-[#E7E3DA] pt-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5F5E57]">
                    Quick Admin Actions
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      updateUser(inspector.user.id, {
                        role: inspector.user.role === "admin" ? "user" : "admin",
                      })
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-4 py-2.5 font-semibold text-[#20211F] hover:border-[#B69A70]"
                  >
                    <Shield className="h-3.5 w-3.5" />
                    {inspector.user.role === "admin" ? "Demote to Standard User" : "Promote to Admin"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateUser(inspector.user.id, {
                        status: inspector.user.status === "suspended" ? "active" : "suspended",
                      })
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-4 py-2.5 font-semibold text-[#20211F] hover:border-[#B69A70]"
                  >
                    {inspector.user.status === "suspended" ? (
                      <>
                        <UserCheck className="h-3.5 w-3.5" /> Reactivate Account
                      </>
                    ) : (
                      <>
                        <UserX className="h-3.5 w-3.5" /> Suspend Account
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => runSupportAction(inspector.user.id, "reset_quota")}
                    data-testid="reset-user-quota-btn"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#242521] px-4 py-2.5 font-semibold text-[#F7F5F0]"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-[#D7BE96]" />
                    Reset User&apos;s Today Quota
                  </button>
                  <button
                    type="button"
                    onClick={() => runSupportAction(inspector.user.id, "revoke_all_qr")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
                  >
                    <ShieldOff className="h-3.5 w-3.5" />
                    Revoke All Public QR Links ({inspector.metrics.activeQrCount})
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
