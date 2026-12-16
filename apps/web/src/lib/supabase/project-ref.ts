/** Hosted Supabase project ref from https://<ref>.supabase.co (not for local 127.0.0.1). */
export function supabaseHostedProjectRef(supabaseUrl: string): string | null {
  try {
    const url = new URL(supabaseUrl.trim());
    if (url.hostname === "127.0.0.1" || url.hostname === "localhost") {
      return null;
    }
    const ref = url.hostname.split(".")[0];
    return ref && ref !== "supabase" ? ref : null;
  } catch {
    return null;
  }
}
