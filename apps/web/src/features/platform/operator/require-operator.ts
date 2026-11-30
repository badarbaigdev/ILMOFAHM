import "server-only";

import { redirect } from "next/navigation";

import { isAuthorizationError } from "@/features/platform/authorization";
import { authorizePlatform } from "@/features/platform/operator/authorize-platform";
import type { PlatformPermission } from "@/features/platform/operator/permissions";
import { EnvValidationError } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/**
 * Loads session + platform authorization for /platform pages.
 * Unauthenticated → sign-in; authenticated non-operators → unauthorized.
 */
export async function requirePlatformOperatorPage(
  permission: PlatformPermission = "platform.organizations.read",
) {
  let supabase;
  let user;
  try {
    supabase = await createServerSupabaseClient();
    const result = await supabase.auth.getUser();
    user = result.data.user;
    if (result.error || !user) {
      redirect("/auth/sign-in?next=/platform");
    }
  } catch (error) {
    if (error instanceof EnvValidationError) {
      redirect("/auth/sign-in?next=/platform&error=missing_env");
    }
    throw error;
  }

  try {
    await authorizePlatform(permission, supabase, { userId: user.id });
  } catch (authError) {
    if (isAuthorizationError(authError)) {
      if (authError.code === "unauthenticated") {
        redirect("/auth/sign-in?next=/platform");
      }
      redirect("/platform/unauthorized");
    }
    throw authError;
  }

  return { supabase, user };
}
