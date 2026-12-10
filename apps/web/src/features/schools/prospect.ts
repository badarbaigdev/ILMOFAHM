import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

/** Paths reachable before a school membership exists. */
export const PROSPECT_SCHOOL_PATHS = new Set(["/school", "/school/account"]);

export function isProspectSchoolPath(pathname: string): boolean {
  return PROSPECT_SCHOOL_PATHS.has(pathname);
}

export async function userHasActiveSchoolMembership(
  supabase: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("school_memberships")
    .select("school_id")
    .eq("user_id", userId)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (error) {
    return false;
  }
  return Boolean(data?.school_id);
}
