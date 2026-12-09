import "server-only";

import { getServerEnv, isEnvValidationError } from "@/lib/env";
import { createServiceSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type ReadinessCheckStatus = "pass" | "fail" | "warn" | "skip";

export type ReadinessCheck = {
  id: string;
  label: string;
  status: ReadinessCheckStatus;
  detail: string;
};

export type BackendReadinessReport = {
  checkedAt: string;
  checks: ReadinessCheck[];
};

function supabaseHost(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "(invalid url)";
  }
}

export async function gatherBackendReadiness(): Promise<BackendReadinessReport> {
  const checks: ReadinessCheck[] = [];
  const push = (
    id: string,
    label: string,
    status: ReadinessCheckStatus,
    detail: string,
  ) => {
    checks.push({ id, label, status, detail });
  };

  let supabaseUrl: string | undefined;
  let appUrl: string | undefined;
  let hasSecret = false;

  try {
    const env = getServerEnv();
    supabaseUrl = env.supabaseUrl;
    appUrl = env.appUrl;
    hasSecret = Boolean(env.supabaseSecretKey?.trim());
    push(
      "env_public",
      "Public Supabase env",
      "pass",
      `URL host ${supabaseHost(env.supabaseUrl)} · APP ${env.appUrl}`,
    );
  } catch (err) {
    if (isEnvValidationError(err)) {
      push(
        "env_public",
        "Public Supabase env",
        "fail",
        `Missing: ${err.missing.join(", ")}. Forms cannot save until set on this deployment.`,
      );
    } else {
      push("env_public", "Public Supabase env", "fail", "Could not read env.");
    }
    return { checkedAt: new Date().toISOString(), checks };
  }

  push(
    "env_secret",
    "Service role key (server)",
    hasSecret ? "pass" : "warn",
    hasSecret
      ? "SUPABASE_SECRET_KEY is set (signed uploads & privileged diagnostics)."
      : "Optional for forms; set for media uploads and row-count diagnostics.",
  );

  if (
    appUrl?.includes("localhost") &&
    process.env.VERCEL_ENV === "production"
  ) {
    push(
      "env_app_url",
      "Production APP URL",
      "fail",
      "NEXT_PUBLIC_APP_URL looks like localhost on a production deployment.",
    );
  } else {
    push("env_app_url", "Production APP URL", "pass", appUrl ?? "—");
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.rpc("submit_marketing_inbound_lead", {
      p_kind: "contact",
      p_contact_name: "Readiness probe",
      p_contact_email: "readiness-probe@invalid.invalid",
      p_contact_phone: null,
      p_school_name: null,
      p_city: null,
      p_subject: null,
      p_message: null,
      p_payload: {},
      p_source_path: "/ops-readiness",
      p_honeypot: "blocked",
    });

    if (error?.code === "42501") {
      push(
        "marketing_rpc",
        "Marketing submit RPC (anon)",
        "pass",
        "submit_marketing_inbound_lead is installed (honeypot probe rejected as expected).",
      );
    } else if (
      error?.code === "PGRST202" ||
      /could not find the function/i.test(error?.message ?? "")
    ) {
      push(
        "marketing_rpc",
        "Marketing submit RPC (anon)",
        "fail",
        "RPC missing. Apply migration 20261208120000+ and 20261208130000_fix_marketing_inbound_audit_calls.sql via supabase db push.",
      );
    } else {
      push(
        "marketing_rpc",
        "Marketing submit RPC (anon)",
        "warn",
        `Unexpected probe response: ${error?.code ?? "—"} ${error?.message ?? ""}`.slice(
          0,
          200,
        ),
      );
    }
  } catch (err) {
    push(
      "marketing_rpc",
      "Marketing submit RPC (anon)",
      "fail",
      err instanceof Error ? err.message : "Probe failed.",
    );
  }

  if (hasSecret) {
    try {
      const admin = createServiceSupabaseClient();
      const marketing = await admin
        .from("marketing_inbound_leads")
        .select("id", { count: "exact", head: true });
      if (marketing.error) {
        push(
          "table_marketing",
          "marketing_inbound_leads table",
          "fail",
          marketing.error.message,
        );
      } else {
        push(
          "table_marketing",
          "marketing_inbound_leads table",
          "pass",
          `Reachable · ${marketing.count ?? 0} row(s) total.`,
        );
      }

      const apps = await admin
        .from("school_applications")
        .select("id", { count: "exact", head: true });
      if (apps.error) {
        push(
          "table_applications",
          "school_applications table",
          "fail",
          apps.error.message,
        );
      } else {
        push(
          "table_applications",
          "school_applications table",
          "pass",
          `Reachable · ${apps.count ?? 0} row(s) total.`,
        );
      }
    } catch (err) {
      push(
        "table_marketing",
        "Database tables (service role)",
        "fail",
        err instanceof Error ? err.message : "Admin client failed.",
      );
    }
  } else {
    push(
      "table_marketing",
      "Row counts (service role)",
      "skip",
      "Set SUPABASE_SECRET_KEY to verify tables and totals from this page.",
    );
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { count, error } = await supabase
      .from("marketing_inbound_leads")
      .select("id", { count: "exact", head: true });
    if (error) {
      push(
        "operator_marketing_rls",
        "Operator can list marketing leads",
        "fail",
        "Sign in as platform operator, or RLS/policies block select: " +
          error.message,
      );
    } else {
      push(
        "operator_marketing_rls",
        "Operator can list marketing leads",
        "pass",
        `Current session sees ${count ?? 0} lead(s). Use Marketing inbound nav queues.`,
      );
    }
  } catch {
    push(
      "operator_marketing_rls",
      "Operator can list marketing leads",
      "warn",
      "Could not run operator session check.",
    );
  }

  void supabaseUrl;

  return {
    checkedAt: new Date().toISOString(),
    checks,
  };
}
