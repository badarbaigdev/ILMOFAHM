import "server-only";

import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

import { loadRequestSchoolContext } from "@/features/schools/cached-context";
import type { loadSchoolContext } from "@/features/schools/context";
import {
  getRequestSupabase,
  getRequestUser,
} from "@/lib/supabase/request-session";
import {
  getRequestSchoolScopeId,
  getRequestSchoolSlug,
} from "@/lib/tenancy/request";

export type SchoolPageBoot = {
  supabase: SupabaseClient;
  user: User;
  loaded: Awaited<ReturnType<typeof loadSchoolContext>>;
  /** `school=<uuid>` query fragment for in-console links. */
  schoolQuery: string;
};

/**
 * Auth + tenant scope for school console pages. Uses request-level caches so
 * layout and page share one `getUser()` and one `loadSchoolContext()`.
 */
export async function bootSchoolPage(
  searchParamsSchool: string | undefined,
  signInNextPath: string,
): Promise<SchoolPageBoot> {
  const user = await getRequestUser();
  if (!user) {
    redirect(`/auth/sign-in?next=${encodeURIComponent(signInNextPath)}`);
  }

  const scopeId = await getRequestSchoolScopeId(searchParamsSchool);
  const slug = (await getRequestSchoolSlug()) ?? "";
  const supabase = await getRequestSupabase();
  const loaded = await loadRequestSchoolContext(scopeId, slug);
  const schoolQuery = loaded.active
    ? `school=${encodeURIComponent(loaded.active.school.id)}`
    : scopeId
      ? `school=${encodeURIComponent(scopeId)}`
      : "";

  return { supabase, user, loaded, schoolQuery };
}

/** Same as {@link bootSchoolPage} but returns null when context load fails (not on redirect). */
export async function bootSchoolPageOrError(
  searchParamsSchool: string | undefined,
  signInNextPath: string,
): Promise<SchoolPageBoot | null> {
  const user = await getRequestUser();
  if (!user) {
    redirect(`/auth/sign-in?next=${encodeURIComponent(signInNextPath)}`);
  }

  try {
    const scopeId = await getRequestSchoolScopeId(searchParamsSchool);
    const slug = (await getRequestSchoolSlug()) ?? "";
    const supabase = await getRequestSupabase();
    const loaded = await loadRequestSchoolContext(scopeId, slug);
    const schoolQuery = loaded.active
      ? `school=${encodeURIComponent(loaded.active.school.id)}`
      : scopeId
        ? `school=${encodeURIComponent(scopeId)}`
        : "";

    return { supabase, user, loaded, schoolQuery };
  } catch {
    return null;
  }
}
