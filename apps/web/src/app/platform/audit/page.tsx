import Link from "next/link";

import { PlatformAuditTable } from "@/features/platform/audit/platform-audit-table";
import { listPlatformAuditEvents } from "@/features/platform/audit/queries";
import { requirePlatformOperatorPage } from "@/features/platform/operator/require-operator";

type PageProps = {
  searchParams: Promise<{
    school?: string;
    user?: string;
    action?: string;
  }>;
};

export default async function PlatformAuditPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const schoolId = params.school?.trim() ?? "";
  const actorUserId = params.user?.trim() ?? "";
  const action = params.action?.trim() ?? "";

  const { supabase } = await requirePlatformOperatorPage(
    "platform.system.read",
  );

  let events: Awaited<ReturnType<typeof listPlatformAuditEvents>> = [];
  try {
    events = await listPlatformAuditEvents(supabase, {
      schoolId: schoolId || undefined,
      actorUserId: actorUserId || undefined,
      action: action || undefined,
    });
  } catch {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
      >
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          System audit log
        </h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load audit events. Confirm the platform audit migration is
          applied on this environment.
        </p>
      </main>
    );
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
    >
      <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-teal uppercase">
        Operations
      </p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
        System audit log
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Append-only record of audited platform and school actions. Filter by
        school ID, actor user ID, or action name. For password recovery, see{" "}
        <Link
          href="/platform/password-recovery"
          className="text-ink underline-offset-2 hover:underline"
        >
          Password recovery
        </Link>
        .
      </p>

      <form
        method="get"
        className="mt-6 flex flex-wrap items-end gap-3 rounded-lg border border-line bg-paper-elevated p-4"
      >
        <label className="block min-w-[12rem] flex-1 text-sm">
          <span className="font-medium text-ink">School ID</span>
          <input
            name="school"
            type="search"
            defaultValue={schoolId}
            placeholder="UUID"
            className="mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-sm outline-none focus-visible:border-teal"
          />
        </label>
        <label className="block min-w-[12rem] flex-1 text-sm">
          <span className="font-medium text-ink">Actor user ID</span>
          <input
            name="user"
            type="search"
            defaultValue={actorUserId}
            placeholder="UUID"
            className="mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-sm outline-none focus-visible:border-teal"
          />
        </label>
        <label className="block min-w-[12rem] flex-1 text-sm">
          <span className="font-medium text-ink">Action contains</span>
          <input
            name="action"
            type="search"
            defaultValue={action}
            placeholder="e.g. support.session"
            className="mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-sm outline-none focus-visible:border-teal"
          />
        </label>
        <button
          type="submit"
          className="rounded-md bg-ink px-4 py-2 text-sm font-medium text-paper-elevated"
        >
          Apply filters
        </button>
        {schoolId || actorUserId || action ? (
          <Link
            href="/platform/audit"
            className="rounded-md border border-line px-4 py-2 text-sm font-medium text-ink no-underline"
          >
            Clear
          </Link>
        ) : null}
      </form>

      <PlatformAuditTable events={events} />
    </main>
  );
}
