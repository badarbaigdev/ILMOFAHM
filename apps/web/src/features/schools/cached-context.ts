import "server-only";

import { cache } from "react";

import { loadSchoolContext } from "@/features/schools/context";
import {
  getRequestSupabase,
  getRequestUser,
} from "@/lib/supabase/request-session";

/**
 * Deduplicates `loadSchoolContext` when the school layout and a page run in the
 * same navigation (same school id + host slug).
 */
export const loadRequestSchoolContext = cache(
  async (requestedSchoolId: string, requestedSchoolSlug: string) => {
    const user = await getRequestUser();
    if (!user) {
      return { memberships: [], active: null };
    }
    const supabase = await getRequestSupabase();
    return loadSchoolContext(
      supabase,
      user.id,
      requestedSchoolId.trim() || undefined,
      requestedSchoolSlug.trim() || undefined,
    );
  },
);
