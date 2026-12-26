import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { DEFAULT_INSTITUTION_PLAN_ID, PLAN_CATALOG, entitlementsToJson, getCatalogPlan } from "@/features/billing/plan-catalog";
import { PUBLIC_PRICING_PAGE_PLAN_IDS } from "@/features/marketing/pricing-tier-presentation";
import { normalizePlanPricingRow, type PlanPricingFormula } from "@/features/billing/plan-pricing";
import { mergePlanEntitlements } from "@/features/schools/billing/entitlements";
import { schoolUserMessages } from "@/features/schools/ui/user-messages";

export type SchoolPlanSnapshot = {
  subscriptionId: string;
  planId: string;
  planName: string;
  status: string;
  billingInterval: string;
  startsAt: string;
  trialEndsAt: string | null;
  renewalAt: string | null;
  cancelledAt: string | null;
  entitlements: Record<string, unknown>;
  highlights: string[];
  isDefaultAssigned?: boolean;
};

export type SchoolPlanChangeRequestRow = {
  id: string;
  schoolId: string;
  requestType: string;
  fromPlanId: string | null;
  targetPlanId: string | null;
  status: string;
  message: string | null;
  reviewNotes: string | null;
  createdAt: string;
  reviewedAt: string | null;
};

export type PublicPlanOption = {
  id: string;
  name: string;
  summary: string;
  highlights: string[];
  entitlements: Record<string, unknown>;
  sortOrder: number;
  pricing: PlanPricingFormula | null;
};

export async function countActiveSchoolStudents(supabase: SupabaseClient, schoolId: string): Promise<number> {
  const { count, error } = await supabase
    .from("school_students")
    .select("id", { count: "exact", head: true })
    .eq("school_id", schoolId)
    .eq("status", "active");

  if (error) {
    throw new Error("Could not count active students.");
  }

  return count ?? 0;
}

export async function getCurrentSchoolSubscription(supabase: SupabaseClient, schoolId: string): Promise<SchoolPlanSnapshot | null> {
  const { data, error } = await supabase
    .from("school_subscriptions")
    .select(
      "id, plan_id, status, billing_interval, starts_at, trial_ends_at, renewal_at, cancelled_at, entitlement_overrides, subscription_plans(name, highlights, entitlements)",
    )
    .eq("school_id", schoolId)
    .eq("is_current", true)
    .maybeSingle();

  if (error) {
    throw new Error("Could not load the school subscription.");
  }
  if (!data) return null;

  const planJoin = data.subscription_plans as
    | {
        name?: string;
        highlights?: unknown;
        entitlements?: unknown;
      }
    | {
        name?: string;
        highlights?: unknown;
        entitlements?: unknown;
      }[]
    | null;

  const plan = Array.isArray(planJoin) ? planJoin[0] : planJoin;
  const baseEntitlements = plan?.entitlements && typeof plan.entitlements === "object" ? (plan.entitlements as Record<string, unknown>) : {};
  const overrides =
    data.entitlement_overrides && typeof data.entitlement_overrides === "object" && !Array.isArray(data.entitlement_overrides)
      ? (data.entitlement_overrides as Record<string, unknown>)
      : {};

  return {
    subscriptionId: String(data.id),
    planId: String(data.plan_id),
    planName: String(plan?.name ?? data.plan_id),
    status: String(data.status),
    billingInterval: String(data.billing_interval),
    startsAt: String(data.starts_at),
    trialEndsAt: data.trial_ends_at ? String(data.trial_ends_at) : null,
    renewalAt: data.renewal_at ? String(data.renewal_at) : null,
    cancelledAt: data.cancelled_at ? String(data.cancelled_at) : null,
    entitlements: mergePlanEntitlements(baseEntitlements, overrides),
    highlights: Array.isArray(plan?.highlights) ? plan!.highlights!.map((h) => String(h)) : [],
  };
}

export function catalogPublicPlanOptions(): PublicPlanOption[] {
  return PLAN_CATALOG.filter((plan) => PUBLIC_PRICING_PAGE_PLAN_IDS.includes(plan.id)).map((plan, index) => ({
    id: plan.id,
    name: plan.name,
    summary: plan.summary,
    highlights: [...plan.highlights],
    entitlements: entitlementsToJson(plan.entitlements),
    sortOrder: (index + 1) * 10,
    pricing: null,
  }));
}

function defaultPlanSnapshot(): SchoolPlanSnapshot {
  const plan = getCatalogPlan(DEFAULT_INSTITUTION_PLAN_ID);
  return {
    subscriptionId: "",
    planId: DEFAULT_INSTITUTION_PLAN_ID,
    planName: plan?.name ?? "Basic",
    status: "active",
    billingInterval: "monthly",
    startsAt: new Date().toISOString(),
    trialEndsAt: null,
    renewalAt: null,
    cancelledAt: null,
    entitlements: plan ? entitlementsToJson(plan.entitlements) : {},
    highlights: plan ? [...plan.highlights] : [],
    isDefaultAssigned: true,
  };
}

export async function ensureSchoolBillingSubscription(supabase: SupabaseClient, schoolId: string): Promise<void> {
  const { error } = await supabase.rpc("ensure_school_billing_subscription", {
    p_school_id: schoolId,
  });
  if (error && !error.message.includes("Could not find the function")) {
    throw error;
  }
}

export type SchoolBillingPageData = {
  current: SchoolPlanSnapshot | null;
  plans: PublicPlanOption[];
  requests: SchoolPlanChangeRequestRow[];
  warnings: string[];
  activeStudentCount: number;
};

export async function loadSchoolBillingPageData(
  supabase: SupabaseClient,
  schoolId: string,
  options: { ensureSubscription: boolean },
): Promise<SchoolBillingPageData> {
  let ensureFailed = false;
  let subscriptionFailed = false;
  let requestsFailed = false;
  let usedDefaultPlan = false;

  if (options.ensureSubscription) {
    try {
      await ensureSchoolBillingSubscription(supabase, schoolId);
    } catch {
      ensureFailed = true;
    }
  }

  let current: SchoolPlanSnapshot | null = null;
  try {
    current = await getCurrentSchoolSubscription(supabase, schoolId);
  } catch {
    subscriptionFailed = true;
  }

  let plans: PublicPlanOption[] = [];
  try {
    plans = await listActivePublicPlans(supabase);
  } catch {
    plans = catalogPublicPlanOptions();
  }
  if (plans.length === 0) {
    plans = catalogPublicPlanOptions();
  }

  if (!current) {
    current = defaultPlanSnapshot();
    usedDefaultPlan = true;
  }

  let requests: SchoolPlanChangeRequestRow[] = [];
  try {
    requests = await listSchoolPlanChangeRequests(supabase, schoolId);
  } catch {
    requestsFailed = true;
  }

  let activeStudentCount = 0;
  try {
    activeStudentCount = await countActiveSchoolStudents(supabase, schoolId);
  } catch {
    activeStudentCount = 0;
  }

  const warnings: string[] = [];
  if (usedDefaultPlan) {
    warnings.push(schoolUserMessages.planBillingDefaultPlan(current.planName));
  } else if (subscriptionFailed || ensureFailed) {
    warnings.push(schoolUserMessages.planBillingRefreshHint);
  }
  if (requestsFailed) {
    warnings.push(schoolUserMessages.planBillingRequestHistoryUnavailable);
  }

  return { current, plans, requests, warnings, activeStudentCount };
}

export async function listActivePublicPlans(supabase: SupabaseClient): Promise<PublicPlanOption[]> {
  const { data, error } = await supabase
    .from("subscription_plans")
    .select(
      "id, name, summary, highlights, entitlements, sort_order, is_active, is_public, pricing_base_amount, pricing_per_student_amount, pricing_max_students, pricing_min_students",
    )
    .eq("is_active", true)
    .eq("is_public", true)
    .in("id", PUBLIC_PRICING_PAGE_PLAN_IDS)
    .order("sort_order", { ascending: true });

  if (error) {
    throw new Error("Could not load plans.");
  }

  return (data ?? []).map((row) => {
    const id = String(row.id);
    const pricing = normalizePlanPricingRow(id, {
      pricing_base_amount: row.pricing_base_amount,
      pricing_per_student_amount: row.pricing_per_student_amount,
      pricing_max_students: row.pricing_max_students,
      pricing_min_students: row.pricing_min_students,
    });
    const hasFormula = pricing.baseAmount != null && pricing.perStudentAmount != null && pricing.maxStudents != null;

    return {
      id,
      name: String(row.name),
      summary: String(row.summary),
      highlights: Array.isArray(row.highlights) ? row.highlights.map((h) => String(h)) : [],
      entitlements: row.entitlements && typeof row.entitlements === "object" ? (row.entitlements as Record<string, unknown>) : {},
      sortOrder: Number(row.sort_order),
      pricing: hasFormula ? pricing : null,
    };
  });
}

export async function listSchoolPlanChangeRequests(supabase: SupabaseClient, schoolId: string): Promise<SchoolPlanChangeRequestRow[]> {
  const { data, error } = await supabase
    .from("school_subscription_change_requests")
    .select("id, school_id, request_type, from_plan_id, target_plan_id, status, message, review_notes, created_at, reviewed_at")
    .eq("school_id", schoolId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    throw new Error("Could not load plan change requests.");
  }

  return (data ?? []).map((row) => ({
    id: String(row.id),
    schoolId: String(row.school_id),
    requestType: String(row.request_type),
    fromPlanId: row.from_plan_id == null ? null : String(row.from_plan_id),
    targetPlanId: row.target_plan_id == null ? null : String(row.target_plan_id),
    status: String(row.status),
    message: row.message == null ? null : String(row.message),
    reviewNotes: row.review_notes == null ? null : String(row.review_notes),
    createdAt: String(row.created_at),
    reviewedAt: row.reviewed_at == null ? null : String(row.reviewed_at),
  }));
}
