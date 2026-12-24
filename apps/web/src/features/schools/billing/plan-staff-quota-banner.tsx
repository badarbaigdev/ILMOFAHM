import Link from "next/link";

import type { StaffQuotaRow, StaffQuotaSnapshot } from "./plan-staff-quota.shared";
import { formatQuotaRemaining } from "./plan-staff-quota.shared";

type Props = {
  schoolId: string;
  snapshot: StaffQuotaSnapshot;
  showTeachers?: boolean;
  showAccountants?: boolean;
  /** When set, show how many directory rows exist without login (informational only). */
  teacherDirectoryProfiles?: number | null;
};

function statusLabel(row: StaffQuotaRow): { text: string; tone: "ok" | "warn" } {
  if (row.max == null) {
    return { text: "Negotiated", tone: "ok" };
  }
  if (row.remaining === 0) {
    return { text: "At plan limit", tone: "warn" };
  }
  return { text: "Within plan", tone: "ok" };
}

export function PlanStaffQuotaBanner({ schoolId, snapshot, showTeachers = true, showAccountants = true, teacherDirectoryProfiles = null }: Props) {
  const rows: StaffQuotaRow[] = [];
  if (showTeachers) rows.push(snapshot.teachers);
  if (showAccountants) rows.push(snapshot.accountants);

  return (
    <section aria-labelledby="plan-staff-quota-heading" className="mb-8 rounded-2xl border border-line bg-paper-elevated p-4 sm:p-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="plan-staff-quota-heading" className="text-sm font-semibold tracking-wide text-ink uppercase">
            Plan usage
          </h2>
          <p className="mt-1 max-w-2xl text-xs text-muted">
            Active counts match the tables on this page. Pending invites reserve a seat until accepted, revoked, or expired.
          </p>
        </div>
        <Link href={`/school/billing?school=${schoolId}`} className="text-xs font-medium text-teal underline-offset-2 hover:underline">
          Plan &amp; billing
        </Link>
      </header>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[32rem] border-collapse text-sm">
          <caption className="sr-only">Staff seats included on your subscription plan</caption>
          <thead>
            <tr className="border-b border-line text-left text-xs font-semibold tracking-wide text-muted uppercase">
              <th scope="col" className="px-2 py-2 font-semibold">
                Role
              </th>
              <th scope="col" className="px-2 py-2 text-right font-semibold">
                Plan limit
              </th>
              <th scope="col" className="px-2 py-2 text-right font-semibold">
                Active
              </th>
              <th scope="col" className="px-2 py-2 text-right font-semibold">
                Invited
              </th>
              <th scope="col" className="px-2 py-2 text-right font-semibold">
                Remaining
              </th>
              <th scope="col" className="px-2 py-2 font-semibold">
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const status = statusLabel(row);
              return (
                <tr key={row.kind} className="border-b border-line/60 last:border-0">
                  <th scope="row" className="px-2 py-3 text-left font-medium text-ink">
                    {row.label}
                  </th>
                  <td className="px-2 py-3 text-right tabular-nums text-ink">{row.max ?? "—"}</td>
                  <td className="px-2 py-3 text-right tabular-nums font-medium text-ink">{row.active}</td>
                  <td className="px-2 py-3 text-right tabular-nums text-ink">{row.pendingInvites}</td>
                  <td className={`px-2 py-3 text-right tabular-nums font-medium ${status.tone === "warn" ? "text-red-700" : "text-ink"}`}>
                    {formatQuotaRemaining(row.remaining)}
                  </td>
                  <td className="px-2 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                        status.tone === "warn" ? "bg-red-50 text-red-800" : "bg-teal/10 text-teal-900"
                      }`}
                    >
                      {status.text}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {teacherDirectoryProfiles != null && teacherDirectoryProfiles > snapshot.teachers.active ? (
        <p className="mt-3 text-xs text-muted" role="note">
          {teacherDirectoryProfiles.toLocaleString("en-PK")} academic teacher profile
          {teacherDirectoryProfiles === 1 ? "" : "s"} in the directory. Only active teacher logins and pending invites above count toward your plan.
        </p>
      ) : null}
    </section>
  );
}
