"use server";

import { authorizePlatform } from "@/features/platform/operator/authorize-platform";
import { isAuthorizationError } from "@/features/platform/authorization";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type SchoolOwnerLoginEmailInspect = {
  email: string;
  authUserExists: boolean;
  pendingInvitationExists: boolean;
  activePlatformOperatorExists: boolean;
};

export async function inspectSchoolOwnerLoginEmail(
  email: string,
): Promise<
  | { ok: true; inspect: SchoolOwnerLoginEmailInspect }
  | { ok: false; error: string }
> {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed.includes("@")) {
    return { ok: false, error: "Enter a valid owner login email." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: "Sign in as a platform operator." };
  }

  try {
    await authorizePlatform("platform.applications.manage", supabase, {
      userId: user.id,
    });
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { ok: false, error: error.message };
    }
    throw error;
  }

  const { data, error } = await supabase.rpc(
    "inspect_school_owner_login_email",
    {
      p_email: trimmed,
    },
  );

  if (error) {
    return {
      ok: false,
      error: error.message || "Could not inspect login email.",
    };
  }

  const row = data as Record<string, unknown> | null;
  if (!row) {
    return { ok: false, error: "Could not inspect login email." };
  }

  return {
    ok: true,
    inspect: {
      email: String(row.email ?? trimmed),
      authUserExists: Boolean(row.auth_user_exists),
      pendingInvitationExists: Boolean(row.pending_invitation_exists),
      activePlatformOperatorExists: Boolean(
        row.active_platform_operator_exists,
      ),
    },
  };
}
