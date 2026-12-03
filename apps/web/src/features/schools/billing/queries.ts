import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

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
};

export async function getCurrentSchoolSubscription(
  supabase: SupabaseClient,
  schoolId: string,
): Promise<SchoolPlanSnapshot | null> {
  const { data, error } = await supabase
    .from("school_subscriptions")
    .select(
      "id, plan_id, status, billing_interval, starts_at, trial_ends_at, renewal_at, cancelled_at, subscription_plans(name, highlights, entitlements)",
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
    entitlements:
      plan?.entitlements && typeof plan.entitlements === "object"
        ? (plan.entitlements as Record<string, unknown>)
        : {},
    highlights: Array.isArray(plan?.highlights)
      ? plan!.highlights!.map((h) => String(h))
      : [],
  };
}

export async function listActivePublicPlans(
  supabase: SupabaseClient,
): Promise<PublicPlanOption[]> {
  const { data, error } = await supabase
    .from("subscription_plans")
    .select(
      "id, name, summary, highlights, entitlements, sort_order, is_active, is_public",
    )
    .eq("is_active", true)
    .eq("is_public", true)
    .order("sort_order", { ascending: true });

  if (error) {
    throw new Error("Could not load plans.");
  }

  return (data ?? []).map((row) => ({
    id: String(row.id),
    name: String(row.name),
    summary: String(row.summary),
    highlights: Array.isArray(row.highlights)
      ? row.highlights.map((h) => String(h))
      : [],
    entitlements:
      row.entitlements && typeof row.entitlements === "object"
        ? (row.entitlements as Record<string, unknown>)
        : {},
    sortOrder: Number(row.sort_order),
  }));
}

export async function listSchoolPlanChangeRequests(
  supabase: SupabaseClient,
  schoolId: string,
): Promise<SchoolPlanChangeRequestRow[]> {
  const { data, error } = await supabase
    .from("school_subscription_change_requests")
    .select(
      "id, school_id, request_type, from_plan_id, target_plan_id, status, message, review_notes, created_at, reviewed_at",
    )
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
    targetPlanId:
      row.target_plan_id == null ? null : String(row.target_plan_id),
    status: String(row.status),
    message: row.message == null ? null : String(row.message),
    reviewNotes: row.review_notes == null ? null : String(row.review_notes),
    createdAt: String(row.created_at),
    reviewedAt: row.reviewed_at == null ? null : String(row.reviewed_at),
  }));
}
