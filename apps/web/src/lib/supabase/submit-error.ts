import "server-only";

import type { PostgrestError } from "@supabase/supabase-js";

export function isFormSubmitDebugEnabled(): boolean {
  const flag = process.env.FORM_SUBMIT_DEBUG?.trim().toLowerCase();
  return flag === "1" || flag === "true" || flag === "yes";
}

export type MappedSubmitError = {
  userMessage: string;
  code: string;
  hint: string;
};

export function mapSupabaseSubmitError(
  error: PostgrestError | { code?: string; message?: string },
  context: "marketing_rpc" | "school_application_insert",
): MappedSubmitError {
  const code = error.code ?? "unknown";
  const message = error.message ?? "";

  if (code === "42501") {
    return {
      code,
      userMessage: "Submission was rejected. Please try again.",
      hint:
        context === "marketing_rpc"
          ? "Honeypot rejected or RPC permission denied."
          : "Insert denied by RLS — check school_applications policies.",
    };
  }

  if (code === "23505") {
    return {
      code,
      userMessage:
        "An open application for this school and email already exists. You do not need to submit again.",
      hint: "Unique constraint on pending school_applications.",
    };
  }

  if (
    code === "PGRST202" ||
    /could not find the function/i.test(message) ||
    /function .* does not exist/i.test(message)
  ) {
    return {
      code: code === "unknown" ? "PGRST202" : code,
      userMessage:
        "Could not save your request. The server database is missing a required migration.",
      hint:
        "Apply Supabase migrations (e.g. supabase db push on the linked project). " +
        "Marketing needs submit_marketing_inbound_lead.",
    };
  }

  if (
    code === "PGRST205" ||
    /relation .* does not exist/i.test(message) ||
    /schema cache/i.test(message)
  ) {
    return {
      code: code === "unknown" ? "PGRST205" : code,
      userMessage:
        "Could not save your request. The server database schema is not up to date.",
      hint: "Run pending SQL migrations on the Supabase project this deployment uses.",
    };
  }

  if (/fetch failed|ENOTFOUND|ETIMEDOUT|ECONNREFUSED/i.test(message)) {
    return {
      code: "network",
      userMessage: "Could not reach the database. Please try again shortly.",
      hint: "Check NEXT_PUBLIC_SUPABASE_URL and network access from the host (Vercel).",
    };
  }

  return {
    code,
    userMessage:
      "Could not save your request. Please try again in a few minutes.",
    hint: message.slice(0, 240) || "Unmapped PostgREST or Postgres error.",
  };
}

export function mapEnvSubmitError(
  missing: readonly string[],
): MappedSubmitError {
  return {
    code: "env_missing",
    userMessage:
      "Registration is temporarily unavailable. Please try again later.",
    hint: `Server missing: ${missing.join(", ")}. Set on Vercel Production and redeploy.`,
  };
}

export function mapUnknownSubmitError(): MappedSubmitError {
  return {
    code: "unknown",
    userMessage:
      "Could not save your request. Please try again in a few minutes.",
    hint: "Unexpected server error. Check deployment logs.",
  };
}

export function applySubmitDiagnostics<T extends { error: string | null }>(
  state: T,
  mapped: MappedSubmitError,
): T & { errorCode: string | null; errorHint: string | null } {
  return {
    ...state,
    errorCode: mapped.code,
    errorHint: isFormSubmitDebugEnabled() ? mapped.hint : null,
  };
}
