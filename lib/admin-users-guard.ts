export interface RoleStatusGuardInput {
  actorUserId: string;
  targetUserId: string;
  targetCurrentRole: "user" | "admin";
  targetCurrentStatus: "active" | "suspended";
  nextRole?: "user" | "admin";
  nextStatus?: "active" | "suspended";
  activeAdminCount: number;
}

export interface RoleStatusGuardResult {
  ok: boolean;
  error?: string;
  code?: string;
}

/**
 * Pure governance guard preventing self-demotion, self-suspension,
 * or removing/suspending the final active administrator in the system.
 */
export function validateAdminUserGovernanceChange(
  input: RoleStatusGuardInput
): RoleStatusGuardResult {
  const isSelf = input.actorUserId === input.targetUserId;
  const resolvedRole = input.nextRole ?? input.targetCurrentRole;
  const resolvedStatus = input.nextStatus ?? input.targetCurrentStatus;

  if (isSelf && resolvedRole !== "admin") {
    return {
      ok: false,
      code: "SELF_DEMOTION_BLOCKED",
      error: "Administrators cannot demote their own account.",
    };
  }

  if (isSelf && resolvedStatus === "suspended") {
    return {
      ok: false,
      code: "SELF_SUSPENSION_BLOCKED",
      error: "Administrators cannot suspend their own account.",
    };
  }

  const wasActiveAdmin =
    input.targetCurrentRole === "admin" && input.targetCurrentStatus === "active";
  const willBeActiveAdmin = resolvedRole === "admin" && resolvedStatus === "active";

  if (wasActiveAdmin && !willBeActiveAdmin && input.activeAdminCount <= 1) {
    return {
      ok: false,
      code: "LAST_ADMIN_LOCKED",
      error: "Cannot demote or suspend the last active administrator.",
    };
  }

  return { ok: true };
}
