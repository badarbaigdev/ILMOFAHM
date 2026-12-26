import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getCurrentSchoolSubscription, type SchoolPlanSnapshot } from "@/features/schools/billing/queries";

import { resolveSchoolSubscriptionAccess, type SchoolSubscriptionAccess } from "./subscription-access.shared";

export type { SchoolSubscriptionAccess, SchoolSubscriptionAccessPhase } from "./subscription-access.shared";
export { resolveSchoolSubscriptionAccess, subscriptionWritesBlockedMessage } from "./subscription-access.shared";

async function refreshTrialStatus(supabase: SupabaseClient, schoolId: string): Promise<void> {
  await supabase.rpc("refresh_school_subscription_trial_status", { p_school_id: schoolId });
}

export async function startSchoolTrialPeriodIfNeeded(supabase: SupabaseClient, schoolId: string): Promise<void> {
  await supabase.rpc("start_school_trial_period", { p_school_id: schoolId });
}

export async function loadSchoolSubscriptionAccess(
  supabase: SupabaseClient,
  schoolId: string,
  options: { refreshStatus?: boolean; startTrialClock?: boolean } = {},
): Promise<{ snapshot: SchoolPlanSnapshot | null; access: SchoolSubscriptionAccess | null }> {
  if (options.refreshStatus !== false) {
    await refreshTrialStatus(supabase, schoolId).catch(() => undefined);
  }
  if (options.startTrialClock) {
    await startSchoolTrialPeriodIfNeeded(supabase, schoolId).catch(() => undefined);
    await refreshTrialStatus(supabase, schoolId).catch(() => undefined);
  }

  const snapshot = await getCurrentSchoolSubscription(supabase, schoolId);
  return { snapshot, access: resolveSchoolSubscriptionAccess(snapshot) };
}
