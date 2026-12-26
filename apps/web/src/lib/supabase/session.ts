import type { AuthError, SupabaseClient, User } from "@supabase/supabase-js";

/** Auth API unreachable (offline, wrong URL, firewall, paused project DNS, etc.). */
export function isAuthUnreachableError(error: Pick<AuthError, "name" | "status" | "message"> | null | undefined): boolean {
  if (!error) return false;
  if (error.status === 0) return true;
  const name = String(error.name ?? "");
  if (name === "AuthRetryableFetchError") return true;
  const message = String(error.message ?? "").toLowerCase();
  return message.includes("fetch failed") || message.includes("network");
}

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

  if (isAuthUnreachableError(error)) {
    // Do not sign out — session cookies may still be valid when the API is back.
    return null;
  }

  return user;
}
