import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { PlanModuleKey } from "@/features/billing/plan-catalog";

import {
  accountantCapacityMessage,
  canAddAccountant,
  canAddActiveStudent,
  canAddTeacher,
  loadSchoolPlanLimits,
  loadSchoolPlanUsage,
  moduleDisabledMessage,
  planHasModule,
  studentCapacityMessage,
  teacherCapacityMessage,
  type ResolvedPlanLimits,
} from "./plan-limits.server";

export type PlanGateResult = { ok: true; limits: ResolvedPlanLimits } | { ok: false; error: string };

async function loadLimitsAndUsage(supabase: SupabaseClient, schoolId: string) {
  const [limits, usage] = await Promise.all([loadSchoolPlanLimits(supabase, schoolId), loadSchoolPlanUsage(supabase, schoolId)]);
  return { limits, usage };
}

export async function assertSchoolPlanModule(supabase: SupabaseClient, schoolId: string, module: PlanModuleKey): Promise<PlanGateResult> {
  const limits = await loadSchoolPlanLimits(supabase, schoolId);
  if (!planHasModule(limits, module)) {
    return { ok: false, error: moduleDisabledMessage(module) };
  }
  return { ok: true, limits };
}

export async function assertSchoolCanAddStudent(supabase: SupabaseClient, schoolId: string, additional = 1): Promise<PlanGateResult> {
  const { limits, usage } = await loadLimitsAndUsage(supabase, schoolId);
  if (limits.maxStudents != null && usage.activeStudents + additional > limits.maxStudents) {
    return { ok: false, error: studentCapacityMessage(limits) };
  }
  if (!canAddActiveStudent(limits, usage) && additional > 0) {
    return { ok: false, error: studentCapacityMessage(limits) };
  }
  return { ok: true, limits };
}

export async function assertSchoolCanAddTeacher(supabase: SupabaseClient, schoolId: string, additional = 1): Promise<PlanGateResult> {
  const { limits, usage } = await loadLimitsAndUsage(supabase, schoolId);
  if (limits.maxTeachers != null && usage.activeTeachers + additional > limits.maxTeachers) {
    return { ok: false, error: teacherCapacityMessage(limits) };
  }
  if (!canAddTeacher(limits, usage) && additional > 0) {
    return { ok: false, error: teacherCapacityMessage(limits) };
  }
  return { ok: true, limits };
}

export async function assertSchoolCanAddAccountant(supabase: SupabaseClient, schoolId: string, additional = 1): Promise<PlanGateResult> {
  const { limits, usage } = await loadLimitsAndUsage(supabase, schoolId);
  if (limits.maxAccountants != null && usage.activeAccountants + additional > limits.maxAccountants) {
    return { ok: false, error: accountantCapacityMessage(limits) };
  }
  if (!canAddAccountant(limits, usage) && additional > 0) {
    return { ok: false, error: accountantCapacityMessage(limits) };
  }
  return { ok: true, limits };
}

export async function assertSchoolBulkManagement(supabase: SupabaseClient, schoolId: string): Promise<PlanGateResult> {
  return assertSchoolPlanModule(supabase, schoolId, "bulk_management");
}
