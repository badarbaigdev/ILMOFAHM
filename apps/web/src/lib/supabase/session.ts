import type { AuthError, SupabaseClient, User } from "@supabase/supabase-js";

/** Session cookies point at a refresh token Supabase no longer has (revoked, rotated, or DB reset). */
export function isStaleAuthSessionError(error: Pick<AuthError, "code" | "message"> | null | undefined): boolean {
  if (!error) return false;
  const code = String(error.code ?? "");
  if (code === "refresh_token_not_found" || code === "invalid_refresh_token" || code === "session_not_found") {
    return true;
  }
  const message = String(error.message ?? "").toLowerCase();
  return message.includes("refresh token") || message.includes("invalid refresh");
}

/**
 * Validates the user JWT via Auth. When refresh fails with a stale token,
 * signs out locally so middleware/RSC stop retrying the bad cookie.
 */
export async function getSupabaseUser(supabase: SupabaseClient): Promise<User | null> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (!error) {
    return user;
  }

  if (isStaleAuthSessionError(error)) {
    try {
      await supabase.auth.signOut();
    } catch {
      // Best-effort cookie cleanup.
    }
    return null;
  }

  return user;
}
