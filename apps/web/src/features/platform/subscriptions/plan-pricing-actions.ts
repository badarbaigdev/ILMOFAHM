"use server";

import { revalidatePath } from "next/cache";

import { isFormulaPricingEditablePlanId } from "@/features/billing/plan-pricing";
import { getCatalogPlan } from "@/features/billing/plan-catalog";
import { authorizePlatform } from "@/features/platform/operator/authorize-platform";
import { isAuthorizationError } from "@/features/platform/authorization";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type UpdatePlanPricingState = { error: string | null; success: string | null };

export const initialUpdatePlanPricingState: UpdatePlanPricingState = { error: null, success: null };

function parseAmount(raw: string): number | null {
  const t = raw.trim();
  if (!t) return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100) / 100;
}

function parseStudentBound(raw: string): number | null {
  const t = raw.trim();
  if (!t) return null;
  const n = Math.floor(Number(t));
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

function parseOptionalMin(raw: string): number | null {
  const t = raw.trim();
  if (!t) return null;
  return parseStudentBound(t);
}

export async function updateSubscriptionPlanPricingAction(_prev: UpdatePlanPricingState, formData: FormData): Promise<UpdatePlanPricingState> {
  const planId = String(formData.get("plan_id") ?? "").trim();
  if (!planId || !isFormulaPricingEditablePlanId(planId)) {
    return { error: "Only published formula tiers can be edited here.", success: null };
  }

  const base = parseAmount(String(formData.get("pricing_base_amount") ?? ""));
  const perStudent = parseAmount(String(formData.get("pricing_per_student_amount") ?? ""));
  const maxStudents = parseStudentBound(String(formData.get("pricing_max_students") ?? ""));
  const minStudents = parseOptionalMin(String(formData.get("pricing_min_students") ?? ""));

  if (base == null || perStudent == null || maxStudents == null) {
    return { error: "Enter valid base amount, per-student amount, and maximum active students.", success: null };
  }

  if (minStudents != null && minStudents > maxStudents) {
    return { error: "Minimum active students cannot exceed the maximum.", success: null };
  }

  const supabase = await createServerSupabaseClient();
  try {
    await authorizePlatform("platform.subscriptions.manage", supabase);
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc("update_subscription_plan_pricing", {
    p_plan_id: planId,
    p_pricing_base_amount: base,
    p_pricing_per_student_amount: perStudent,
    p_pricing_max_students: maxStudents,
    p_pricing_min_students: minStudents,
  });

  if (error) {
    return { error: error.message, success: null };
  }

  revalidatePath("/platform/plans");
  revalidatePath("/pricing");

  const label = getCatalogPlan(planId)?.name ?? planId;
  return { error: null, success: `${label} pricing updated.` };
}
