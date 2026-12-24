import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getCurrentSchoolSubscription } from "@/features/schools/billing/queries";

import { parseResolvedPlanLimits, type ResolvedPlanLimits, type SchoolPlanUsage } from "./plan-limits.shared";

export type { ResolvedPlanLimits, SchoolPlanUsage } from "./plan-limits.shared";
export {
  accountantCapacityMessage,
  canAddAccountant,
  canAddActiveStudent,
  canAddTeacher,
  moduleDisabledMessage,
  parseResolvedPlanLimits,
  planHasModule,
  planUpgradeHint,
  studentCapacityMessage,
  teacherCapacityMessage,
} from "./plan-limits.shared";

export async function loadSchoolPlanLimits(supabase: SupabaseClient, schoolId: string): Promise<ResolvedPlanLimits> {
  const current = await getCurrentSchoolSubscription(supabase, schoolId);
  const planId = current?.planId ?? "basic";
  const entitlements = current?.entitlements ?? {};
  return parseResolvedPlanLimits(planId, entitlements);
}

export async function loadSchoolPlanUsage(supabase: SupabaseClient, schoolId: string): Promise<SchoolPlanUsage> {
  const [studentsRes, teachersRes, accountantsRes] = await Promise.all([
    supabase.from("school_students").select("id", { count: "exact", head: true }).eq("school_id", schoolId).eq("status", "active"),
    supabase.from("school_teachers").select("id", { count: "exact", head: true }).eq("school_id", schoolId).eq("status", "active"),
    supabase
      .from("school_memberships")
      .select("id", { count: "exact", head: true })
      .eq("school_id", schoolId)
      .eq("status", "active")
      .eq("role", "accountant"),
  ]);

  return {
    activeStudents: studentsRes.count ?? 0,
    activeTeachers: teachersRes.count ?? 0,
    activeAccountants: accountantsRes.count ?? 0,
  };
}
