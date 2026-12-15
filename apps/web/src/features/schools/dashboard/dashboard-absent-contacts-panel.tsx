import Link from "next/link";

import {
  ATTENDANCE_STATUS_LABELS,
  attendanceStatusLabel,
} from "@/features/schools/attendance/validate";
import type { AbsentStudentParentContactRow } from "@/features/schools/dashboard/dashboard-insights.shared";

type Props = {
  schoolId: string;
  dateLabel: string;
  rows: AbsentStudentParentContactRow[];
};

export function DashboardAbsentContactsPanel({
  schoolId,
  dateLabel,
  rows,
}: Props) {
  const q = `school=${encodeURIComponent(schoolId)}`;

  return (
    <section
      aria-labelledby="absent-parent-contacts-heading"
      className="mt-6 rounded-2xl border border-line bg-paper-elevated p-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="absent-parent-contacts-heading"
            className="text-sm font-semibold text-ink"
          >
            Absent & late — parent contacts
          </h2>
          <p className="mt-1 text-sm text-muted">
            Students marked absent or late in submitted registers for{" "}
            {dateLabel}. Primary guardian numbers for calling or messaging
            parents.
          </p>
        </div>
        <Link
          href={`/school/attendance?${q}`}
          className="text-sm font-medium text-teal no-underline hover:underline"
        >
          Open attendance
        </Link>
      </div>

      {rows.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-line bg-paper px-3 py-4 text-sm text-muted">
          No absent or late students in submitted attendance for today, or
          registers are still in draft.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-line">
          <table className="min-w-full border-collapse text-left text-sm">
            <thead className="border-b border-line bg-paper text-xs text-muted uppercase">
              <tr>
                <th className="px-3 py-2.5 font-medium">Student</th>
                <th className="px-3 py-2.5 font-medium">Class</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-3 py-2.5 font-medium">Guardian</th>
                <th className="px-3 py-2.5 font-medium">Phone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {rows.map((row) => (
                <tr
                  key={`${row.studentId}-${row.classLabel}-${row.attendanceStatus}`}
                >
                  <td className="px-3 py-2.5 font-medium text-ink">
                    <Link
                      href={`/school/students/${row.studentId}?${q}`}
                      className="text-ink underline-offset-2 hover:text-teal hover:underline"
                    >
                      {row.studentName}
                    </Link>
                  </td>
                  <td className="px-3 py-2.5 text-muted">{row.classLabel}</td>
                  <td className="px-3 py-2.5 text-ink">
                    {attendanceStatusLabel(row.attendanceStatus)}
                  </td>
                  <td className="px-3 py-2.5 text-ink">
                    {row.guardianName ?? (
                      <span className="text-muted">No guardian linked</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    {row.phone ? (
                      <p>
                        <a
                          href={`tel:${row.phone.replace(/\s/g, "")}`}
                          className="font-medium text-teal no-underline hover:underline"
                        >
                          {row.phone}
                        </a>
                        {row.extraPhones.length > 0 ? (
                          <span className="mt-0.5 block text-xs text-muted">
                            Also:{" "}
                            {row.extraPhones.map((p, i) => (
                              <span key={p}>
                                {i > 0 ? ", " : null}
                                <a
                                  href={`tel:${p.replace(/\s/g, "")}`}
                                  className="text-teal no-underline hover:underline"
                                >
                                  {p}
                                </a>
                              </span>
                            ))}
                          </span>
                        ) : null}
                      </p>
                    ) : (
                      <Link
                        href={`/school/guardians?${q}`}
                        className="text-xs text-muted underline-offset-2 hover:text-teal hover:underline"
                      >
                        Add phone in Guardians
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-line bg-paper px-3 py-2 text-xs text-muted">
            {rows.length} students · {ATTENDANCE_STATUS_LABELS.absent} and{" "}
            {ATTENDANCE_STATUS_LABELS.late.toLowerCase()} only
          </p>
        </div>
      )}
    </section>
  );
}
