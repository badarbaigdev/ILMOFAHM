import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getCurrentSchoolSubscription } from "@/features/schools/billing/queries";

import { buildStaffQuotaSnapshot } from "./plan-staff-quota.shared";
import { parseResolvedPlanLimits, type ResolvedPlanLimits, type SchoolPlanUsage } from "./plan-limits.shared";

export type { ResolvedPlanLimits, SchoolPlanUsage } from "./plan-limits.shared";
export {
  accountantCapacityMessage,
  canAddAccountant,
  canAddActiveStudent,
  canAddCampus,
  canAddTeacher,
  campusCapacityMessage,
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
  const [studentsRes, teachersRes, accountantsRes, campusesRes, invitesRes] = await Promise.all([
    supabase.from("school_students").select("id", { count: "exact", head: true }).eq("school_id", schoolId).eq("status", "active"),
    supabase
      .from("school_memberships")
      .select("id", { count: "exact", head: true })
      .eq("school_id", schoolId)
      .eq("status", "active")
      .eq("role", "teacher"),
    supabase
      .from("school_memberships")
      .select("id", { count: "exact", head: true })
      .eq("school_id", schoolId)
      .eq("status", "active")
      .eq("role", "accountant"),
    supabase.from("school_campuses").select("id", { count: "exact", head: true }).eq("school_id", schoolId).eq("status", "active"),
    supabase.from("school_invitations").select("role").eq("school_id", schoolId).eq("status", "pending"),
  ]);

  let pendingTeacherInvites = 0;
  let pendingAccountantInvites = 0;
  if (!invitesRes.error && invitesRes.data) {
    for (const row of invitesRes.data) {
      const role = String(row.role);
      if (role === "teacher") pendingTeacherInvites += 1;
      if (role === "accountant") pendingAccountantInvites += 1;
    }
  }

  return {
    activeStudents: studentsRes.count ?? 0,
    activeTeachers: teachersRes.count ?? 0,
    activeAccountants: accountantsRes.count ?? 0,
    activeCampuses: campusesRes.count ?? 0,
    pendingTeacherInvites,
    pendingAccountantInvites,
  };
}

export async function loadSchoolStaffQuotaSnapshot(supabase: SupabaseClient, schoolId: string) {
  const [limits, usage] = await Promise.all([loadSchoolPlanLimits(supabase, schoolId), loadSchoolPlanUsage(supabase, schoolId)]);
  return { limits, usage, snapshot: buildStaffQuotaSnapshot(limits, usage) };
}
