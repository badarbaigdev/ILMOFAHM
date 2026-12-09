import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

const STAFF_AUDIT_ACTION_PREFIXES = [
  "school.membership.",
  "school.password_recovery.",
  "school.teacher_section_assignments.",
] as const;

export type SchoolStaffAuditRow = {
  id: string;
  action: string;
  actorRole: string | null;
  targetType: string | null;
  targetId: string | null;
  outcome: string;
  createdAt: string;
};

export type SchoolPasswordRecoveryRow = {
  id: string;
  requesterEmail: string;
  requesterRole: string | null;
  status: string;
  reason: string;
  createdAt: string;
  reviewedAt: string | null;
};

export async function listSchoolStaffAuditEvents(
  supabase: SupabaseClient,
  schoolId: string,
  limit = 40,
): Promise<SchoolStaffAuditRow[]> {
  const { data, error } = await supabase
    .from("audit_events")
    .select(
      "id, action, actor_role, target_type, target_id, outcome, created_at",
    )
    .eq("school_id", schoolId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error("Could not load staff activity.");
  }

  return (data ?? [])
    .filter((row) => {
      const action = String(row.action ?? "");
      return STAFF_AUDIT_ACTION_PREFIXES.some((prefix) =>
        action.startsWith(prefix),
      );
    })
    .map((row) => ({
      id: String(row.id),
      action: String(row.action),
      actorRole: row.actor_role == null ? null : String(row.actor_role),
      targetType: row.target_type == null ? null : String(row.target_type),
      targetId: row.target_id == null ? null : String(row.target_id),
      outcome: String(row.outcome ?? "success"),
      createdAt: String(row.created_at),
    }));
}

export async function listSchoolPasswordRecoveryRequests(
  supabase: SupabaseClient,
  schoolId: string,
): Promise<SchoolPasswordRecoveryRow[]> {
  const { data, error } = await supabase
    .from("school_password_recovery_requests")
    .select(
      "id, requester_email, requester_role, status, reason, created_at, reviewed_at",
    )
    .eq("school_id", schoolId)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    throw new Error("Could not load password recovery requests.");
  }

  return (data ?? []).map((row) => ({
    id: String(row.id),
    requesterEmail: String(row.requester_email),
    requesterRole:
      row.requester_role == null ? null : String(row.requester_role),
    status: String(row.status),
    reason: String(row.reason),
    createdAt: String(row.created_at),
    reviewedAt: row.reviewed_at == null ? null : String(row.reviewed_at),
  }));
}
