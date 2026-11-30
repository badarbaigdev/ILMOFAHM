/**
 * Auth cookie options that keep sign-in working across live hosts.
 *
 * - Path mode (no ROOT_DOMAIN): host-only cookies (default localhost/path deploy).
 * - Host routing (ADR-0002): share the session on `.<apex>` so
 *   `admin.`, `{slug}.`, and apex stay signed in together.
 */
export function supabaseAuthCookieOptions(): {
  path: string;
  sameSite: "lax";
  secure: boolean;
  domain?: string;
} {
  const root = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim() || undefined;
  const onVercel = Boolean(process.env.VERCEL);
  const secure =
    process.env.NODE_ENV === "production" ||
    onVercel ||
    process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") === true;

  const options: {
    path: string;
    sameSite: "lax";
    secure: boolean;
    domain?: string;
  } = {
    path: "/",
    sameSite: "lax",
    secure,
  };

  if (root && root !== "localhost") {
    options.domain = `.${root}`;
  }

  return options;
}
