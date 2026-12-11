"use server";

import { authorizePlatform } from "@/features/platform/operator/authorize-platform";
import { gatherBackendReadiness } from "@/features/platform/ops/readiness";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function refreshBackendReadinessAction() {
  const supabase = await createServerSupabaseClient();
  await authorizePlatform("platform.system.read", supabase);
  return gatherBackendReadiness();
}
