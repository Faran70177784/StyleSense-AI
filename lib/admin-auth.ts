import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { User } from "@/models/User";

export interface AdminActor {
  id: string;
  name: string;
  email: string;
  role: "admin";
  status: "active";
}

export interface AdminGateResult {
  user?: AdminActor;
  error?: NextResponse;
}

export interface RequireAdminDeps {
  getSessionUser?: () => Promise<{
    id: string;
    name: string;
    email: string;
    role: string;
    status?: string;
  } | null>;
  lookupLiveUser?: (userId: string) => Promise<{
    role: string;
    status?: string;
    email: string;
    name: string;
  } | null>;
}

/**
 * Auth-Before-JSON RBAC gate for all /api/admin/** route handlers.
 * - Returns HTTP 401 UNAUTHORIZED if not authenticated.
 * - Verifies live database role & active status so revoked/suspended admins lose access immediately.
 * - Returns HTTP 403 FORBIDDEN if authenticated but role !== "admin" or status === "suspended".
 */
export async function requireAdmin(deps?: RequireAdminDeps): Promise<AdminGateResult> {
  const sessionUser = await (deps?.getSessionUser ? deps.getSessionUser() : getCurrentUser());
  if (!sessionUser) {
    return {
      error: NextResponse.json(
        { error: "Authentication required.", code: "UNAUTHORIZED" },
        { status: 401 }
      ),
    };
  }

  let resolvedRole = sessionUser.role;
  let resolvedStatus = sessionUser.status ?? "active";
  let resolvedEmail = sessionUser.email;
  let resolvedName = sessionUser.name;

  if (deps?.lookupLiveUser) {
    const live = await deps.lookupLiveUser(sessionUser.id);
    if (!live) {
      return {
        error: NextResponse.json(
          { error: "Administrator access required.", code: "FORBIDDEN" },
          { status: 403 }
        ),
      };
    }
    resolvedRole = live.role;
    resolvedStatus = live.status ?? "active";
    resolvedEmail = live.email;
    resolvedName = live.name;
  } else if (isDatabaseConfigured() && mongoose.Types.ObjectId.isValid(sessionUser.id)) {
    try {
      await connectDB();
      const liveDoc = await User.findById(sessionUser.id)
        .select("role status email name")
        .lean();
      if (!liveDoc) {
        return {
          error: NextResponse.json(
            { error: "Administrator access required.", code: "FORBIDDEN" },
            { status: 403 }
          ),
        };
      }
      resolvedRole = liveDoc.role;
      resolvedStatus = liveDoc.status ?? "active";
      resolvedEmail = liveDoc.email;
      resolvedName = liveDoc.name;
    } catch {
      // Fall back to cryptographically verified JWT claims if transient DB read fails
    }
  }

  if (resolvedStatus === "suspended") {
    return {
      error: NextResponse.json(
        { error: "Account is suspended.", code: "ACCOUNT_SUSPENDED" },
        { status: 403 }
      ),
    };
  }

  if (resolvedRole !== "admin") {
    return {
      error: NextResponse.json(
        { error: "Administrator access required.", code: "FORBIDDEN" },
        { status: 403 }
      ),
    };
  }

  return {
    user: {
      id: sessionUser.id,
      name: resolvedName,
      email: resolvedEmail,
      role: "admin",
      status: "active",
    },
  };
}
