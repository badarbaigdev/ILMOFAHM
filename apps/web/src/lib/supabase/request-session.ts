import "server-only";

import { cache } from "react";
import type { User } from "@supabase/supabase-js";

import { createServerSupabaseClient } from "@/lib/supabase/server";

/** One cookie-backed Supabase client per RSC request (layout + page). */
export const getRequestSupabase = cache(createServerSupabaseClient);

/** One `getUser()` per RSC request — avoids duplicate auth round-trips. */
export const getRequestUser = cache(async (): Promise<User | null> => {
  const supabase = await getRequestSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

export const getRequestProfileLabel = cache(
  async (userId: string): Promise<string | null> => {
    const supabase = await getRequestSupabase();
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", userId)
      .maybeSingle();
    const name = (profile?.full_name as string | undefined)?.trim();
    return name && name.length > 0 ? name : null;
  },
);
