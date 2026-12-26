import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { PlanModuleKey } from "@/features/billing/plan-catalog";

import { assertSchoolPlanModule } from "./plan-enforcement";

export async function schoolPlanFeatureBlocked(supabase: SupabaseClient, schoolId: string, module: PlanModuleKey): Promise<string | null> {
  const gate = await assertSchoolPlanModule(supabase, schoolId, module);
  if (!gate.ok) {
    return gate.error;
  }
  return null;
}
