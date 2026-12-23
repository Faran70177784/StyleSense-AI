import { redirect } from "next/navigation";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { User } from "@/models/User";
import { AdminNavTabs } from "@/components/admin/AdminNavTabs";

/**
 * Server-side RBAC layout guard for ALL /admin/** routes.
 * - Unauthenticated -> /login
 * - Authenticated non-admin or suspended -> /dashboard
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?callbackUrl=/admin");
  }

  let isAuthorizedAdmin = user.role === "admin" && user.status !== "suspended";

  if (isDatabaseConfigured() && mongoose.Types.ObjectId.isValid(user.id)) {
    try {
      await connectDB();
      const liveUser = await User.findById(user.id).select("role status").lean();
      isAuthorizedAdmin =
        Boolean(liveUser) && liveUser?.role === "admin" && liveUser?.status !== "suspended";
    } catch {
      // Retain cryptographically signed session check on transient DB blip
    }
  }

  if (!isAuthorizedAdmin) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminNavTabs adminEmail={user.email} />
      {children}
    </div>
  );
}
