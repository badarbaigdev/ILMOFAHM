"use client";

import { useState } from "react";

import type { BackendReadinessReport } from "@/features/platform/ops/readiness";
import { refreshBackendReadinessAction } from "@/features/platform/ops/readiness-actions";

const STATUS_STYLE: Record<
  BackendReadinessReport["checks"][number]["status"],
  string
> = {
  pass: "text-emerald-700 bg-emerald-50 border-emerald-200",
  fail: "text-red-800 bg-red-50 border-red-200",
  warn: "text-amber-900 bg-amber-50 border-amber-200",
  skip: "text-muted bg-paper border-line",
};

export function PlatformBackendPanel({
  initialReport,
}: {
  initialReport: BackendReadinessReport;
}) {
  const [report, setReport] = useState(initialReport);
  const [pending, setPending] = useState(false);

  async function refresh() {
    setPending(true);
    try {
      const next = await refreshBackendReadinessAction();
      setReport(next);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-line bg-paper-elevated p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-ink">Connection checks</h2>
            <p className="mt-1 text-sm text-muted">
              Last run: {new Date(report.checkedAt).toLocaleString()}
            </p>
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={() => void refresh()}
            className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60"
          >
            {pending ? "Checking…" : "Run checks again"}
          </button>
        </div>
        <ul className="mt-4 space-y-2">
          {report.checks.map((check) => (
            <li
              key={check.id}
              className={[
                "rounded-lg border px-4 py-3 text-sm",
                STATUS_STYLE[check.status],
              ].join(" ")}
            >
              <p className="font-medium">{check.label}</p>
              <p className="mt-1 opacity-90">{check.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-line p-5">
        <h2 className="font-semibold text-ink">
          When forms do not appear in admin
        </h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink-soft">
          <li>
            Confirm Vercel <strong>Production</strong> env uses the Supabase
            project you migrated with{" "}
            <code className="text-xs">supabase db push</code>.
          </li>
          <li>
            Submit a test form and note the <strong>Reference</strong> code on
            errors (e.g. <code className="text-xs">PGRST202</code> = missing
            RPC).
          </li>
          <li>
            Set <code className="text-xs">FORM_SUBMIT_DEBUG=true</code> on
            staging to show operator hints on public forms.
          </li>
          <li>
            Sign in as an <strong>active platform operator</strong>.
          </li>
          <li>
            Registration → <strong>Schools → Registration requests</strong>.
            Marketing → <strong>Marketing inbound</strong>.
          </li>
        </ol>
      </section>

      <section className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">
        <h2 className="font-semibold text-ink">
          Scripts (run on your machine)
        </h2>
        <ul className="mt-2 space-y-1 font-mono text-xs text-ink-soft">
          <li>./scripts/check-app-supabase-env.sh</li>
          <li>./scripts/supabase-migrate-linked.sh</li>
          <li>./scripts/supabase-backup-linked.sh</li>
          <li>./scripts/supabase-local.sh status | reset | test</li>
        </ul>
        <p className="mt-3">
          Guide:{" "}
          <code className="text-ink">
            docs/11-supabase-operations-and-environments.md
          </code>
        </p>
      </section>
    </div>
  );
}
