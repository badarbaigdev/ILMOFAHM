import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { PlanModuleKey } from "@/features/billing/plan-catalog";

import {
  accountantCapacityMessage,
  canAddAccountant,
  canAddActiveStudent,
  canAddCampus,
  canAddTeacher,
  campusCapacityMessage,
  loadSchoolPlanLimits,
  loadSchoolPlanUsage,
  moduleDisabledMessage,
  planHasModule,
  studentCapacityMessage,
  teacherCapacityMessage,
  type ResolvedPlanLimits,
} from "./plan-limits.server";
import { loadSchoolSubscriptionAccess, subscriptionWritesBlockedMessage } from "./subscription-access.server";

export type PlanGateResult = { ok: true; limits: ResolvedPlanLimits } | { ok: false; error: string };

export async function assertSchoolSubscriptionWritable(supabase: SupabaseClient, schoolId: string): Promise<PlanGateResult> {
  const { access } = await loadSchoolSubscriptionAccess(supabase, schoolId, { refreshStatus: true });
  if (access?.writesBlocked) {
    return { ok: false, error: subscriptionWritesBlockedMessage(access.planName) };
  }
  const limits = await loadSchoolPlanLimits(supabase, schoolId);
  return { ok: true, limits };
}

async function loadLimitsAndUsage(supabase: SupabaseClient, schoolId: string) {
  const [limits, usage] = await Promise.all([loadSchoolPlanLimits(supabase, schoolId), loadSchoolPlanUsage(supabase, schoolId)]);
  return { limits, usage };
}

async function assertWritableThen<T extends PlanGateResult>(
  supabase: SupabaseClient,
  schoolId: string,
  next: () => Promise<T>,
): Promise<T | PlanGateResult> {
  const writeGate = await assertSchoolSubscriptionWritable(supabase, schoolId);
  if (!writeGate.ok) return writeGate;
  return next();
}

export async function assertSchoolPlanModule(supabase: SupabaseClient, schoolId: string, module: PlanModuleKey): Promise<PlanGateResult> {
  return assertWritableThen(supabase, schoolId, async () => {
    const limits = await loadSchoolPlanLimits(supabase, schoolId);
    if (!planHasModule(limits, module)) {
      return { ok: false, error: moduleDisabledMessage(module) };
    }
    return { ok: true, limits };
  });
}

export async function assertSchoolCanAddStudent(supabase: SupabaseClient, schoolId: string, additional = 1): Promise<PlanGateResult> {
  return assertWritableThen(supabase, schoolId, async () => {
    const { limits, usage } = await loadLimitsAndUsage(supabase, schoolId);
    if (limits.maxStudents != null && usage.activeStudents + additional > limits.maxStudents) {
      return { ok: false, error: studentCapacityMessage(limits, usage) };
    }
    if (!canAddActiveStudent(limits, usage) && additional > 0) {
      return { ok: false, error: studentCapacityMessage(limits, usage) };
    }
    return { ok: true, limits };
  });
}

export async function assertSchoolCanAddTeacher(supabase: SupabaseClient, schoolId: string, additional = 1): Promise<PlanGateResult> {
  return assertWritableThen(supabase, schoolId, async () => {
    const { limits, usage } = await loadLimitsAndUsage(supabase, schoolId);
    if (limits.maxTeachers != null && usage.activeTeachers + usage.pendingTeacherInvites + additional > limits.maxTeachers) {
      return { ok: false, error: teacherCapacityMessage(limits, usage) };
    }
    if (!canAddTeacher(limits, usage) && additional > 0) {
      return { ok: false, error: teacherCapacityMessage(limits, usage) };
    }
    return { ok: true, limits };
  });
}

export async function assertSchoolCanAddAccountant(supabase: SupabaseClient, schoolId: string, additional = 1): Promise<PlanGateResult> {
  return assertWritableThen(supabase, schoolId, async () => {
    const { limits, usage } = await loadLimitsAndUsage(supabase, schoolId);
    if (limits.maxAccountants != null && usage.activeAccountants + usage.pendingAccountantInvites + additional > limits.maxAccountants) {
      return { ok: false, error: accountantCapacityMessage(limits, usage) };
    }
    if (!canAddAccountant(limits, usage) && additional > 0) {
      return { ok: false, error: accountantCapacityMessage(limits, usage) };
    }
    return { ok: true, limits };
  });
}

export async function assertSchoolBulkManagement(supabase: SupabaseClient, schoolId: string): Promise<PlanGateResult> {
  return assertSchoolPlanModule(supabase, schoolId, "bulk_management");
}

export async function assertSchoolCanAddCampus(supabase: SupabaseClient, schoolId: string): Promise<PlanGateResult> {
  return assertWritableThen(supabase, schoolId, async () => {
    const { limits, usage } = await loadLimitsAndUsage(supabase, schoolId);
    if (!planHasModule(limits, "settings_campuses") && limits.planId !== "custom") {
      return { ok: false, error: moduleDisabledMessage("settings_campuses") };
    }
    if (!canAddCampus(limits, usage)) {
      return { ok: false, error: campusCapacityMessage(limits, usage) };
    }
    return { ok: true, limits };
  });
}
