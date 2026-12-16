import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

export type SchoolSetupGuidePrefs = {
  firstPresentedAt: string | null;
  lastDismissedAt: string | null;
  completedAcknowledgedAt: string | null;
  stepsSnapshot: Record<string, boolean>;
};

export async function loadSchoolSetupGuidePrefs(supabase: SupabaseClient, schoolId: string, userId: string): Promise<SchoolSetupGuidePrefs> {
  const { data, error } = await supabase
    .from("school_admin_setup_guide")
    .select("first_presented_at, last_dismissed_at, completed_acknowledged_at, steps_snapshot")
    .eq("school_id", schoolId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    return {
      firstPresentedAt: null,
      lastDismissedAt: null,
      completedAcknowledgedAt: null,
      stepsSnapshot: {},
    };
  }

  if (!data) {
    return {
      firstPresentedAt: null,
      lastDismissedAt: null,
      completedAcknowledgedAt: null,
      stepsSnapshot: {},
    };
  }

  const snap = data.steps_snapshot;
  return {
    firstPresentedAt: data.first_presented_at,
    lastDismissedAt: data.last_dismissed_at,
    completedAcknowledgedAt: data.completed_acknowledged_at,
    stepsSnapshot: snap && typeof snap === "object" && !Array.isArray(snap) ? (snap as Record<string, boolean>) : {},
  };
}
