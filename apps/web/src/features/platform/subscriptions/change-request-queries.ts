import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

export type PlatformPlanChangeRequestRow = {
  id: string;
  schoolId: string;
  schoolName: string;
  requestType: string;
  fromPlanId: string | null;
  targetPlanId: string | null;
  status: string;
  message: string | null;
  createdAt: string;
};

export async function listPendingPlanChangeRequestsForSchool(supabase: SupabaseClient, schoolId: string): Promise<PlatformPlanChangeRequestRow[]> {
  const all = await listPendingPlanChangeRequests(supabase);
  return all.filter((r) => r.schoolId === schoolId);
}

export async function listPendingPlanChangeRequests(supabase: SupabaseClient): Promise<PlatformPlanChangeRequestRow[]> {
  const { data, error } = await supabase
    .from("school_subscription_change_requests")
    .select("id, school_id, request_type, from_plan_id, target_plan_id, status, message, created_at, schools(name)")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) {
    throw new Error("Could not load plan change requests.");
  }

  return (data ?? []).map((row) => {
    const schoolJoin = row.schools as { name?: string } | { name?: string }[] | null;
    const school = Array.isArray(schoolJoin) ? schoolJoin[0] : schoolJoin;
    return {
      id: String(row.id),
      schoolId: String(row.school_id),
      schoolName: String(school?.name ?? "School"),
      requestType: String(row.request_type),
      fromPlanId: row.from_plan_id == null ? null : String(row.from_plan_id),
      targetPlanId: row.target_plan_id == null ? null : String(row.target_plan_id),
      status: String(row.status),
      message: row.message == null ? null : String(row.message),
      createdAt: String(row.created_at),
    };
  });
}
