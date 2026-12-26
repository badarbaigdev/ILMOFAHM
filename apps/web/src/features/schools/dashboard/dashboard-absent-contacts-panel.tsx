import Link from "next/link";

import { ClassAttendanceStackedBarChart } from "@/features/platform/ui/dashboard-charts";
import { attendanceStatusLabel } from "@/features/schools/attendance/validate";
import type { AbsentStudentParentContactRow, ClassAttendanceBarRow } from "@/features/schools/dashboard/dashboard-insights.shared";

const PREVIEW_LIMIT = 4;

type Props = {
  schoolId: string;
  dateLabel: string;
  rows: AbsentStudentParentContactRow[];
  classAttendance?: ClassAttendanceBarRow[];
};

export function DashboardAbsentContactsPanel({ schoolId, dateLabel, rows, classAttendance = [] }: Props) {
  const q = `school=${encodeURIComponent(schoolId)}`;
  const absentCount = rows.filter((r) => r.attendanceStatus === "absent").length;
  const lateCount = rows.filter((r) => r.attendanceStatus === "late").length;
  const preview = rows.slice(0, PREVIEW_LIMIT);
  const rest = rows.length - preview.length;

  return (
    <section aria-labelledby="absent-parent-contacts-heading" className="mt-6 rounded-2xl border border-line bg-paper-elevated px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="absent-parent-contacts-heading" className="text-sm font-semibold text-ink">
            Absent &amp; late — parent contacts
          </h2>
          <p className="mt-1 text-xs text-muted sm:text-sm">{dateLabel} · classes with attendance already handed in. Tap a number to call parents.</p>
        </div>
        <Link
          href={`/school/attendance?${q}`}
          className="shrink-0 rounded-lg border border-line bg-paper px-3 py-1.5 text-sm font-medium text-teal no-underline hover:border-teal/40"
        >
          Full list
        </Link>
      </div>

      <ClassAttendanceStackedBarChart title="Attendance by class (submitted today)" rows={classAttendance} />

      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No absent or late students in completed attendance for today.</p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-950 tabular-nums">{absentCount} absent</span>
            <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-950 tabular-nums">{lateCount} late</span>
            <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-muted tabular-nums">{rows.length} to contact</span>
          </div>
          <ul className="mt-3 divide-y divide-line/70 rounded-xl border border-line bg-paper">
            {preview.map((row) => (
              <li
                key={`${row.studentId}-${row.classLabel}-${row.attendanceStatus}`}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <Link
                    href={`/school/students/${row.studentId}?${q}`}
                    className="font-medium text-ink underline-offset-2 hover:text-teal hover:underline"
                  >
                    {row.studentName}
                  </Link>
                  <span className="mx-1.5 text-line">·</span>
                  <span className="text-muted">{row.classLabel}</span>
                  <span className="mx-1.5 text-line">·</span>
                  <span className="text-xs text-muted">{attendanceStatusLabel(row.attendanceStatus)}</span>
                </div>
                <div className="shrink-0 text-right">
                  {row.phone ? (
                    <a href={`tel:${row.phone.replace(/\s/g, "")}`} className="font-medium text-teal no-underline hover:underline">
                      {row.phone}
                    </a>
                  ) : (
                    <span className="text-xs text-muted">No phone</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {rest > 0 ? (
            <p className="mt-2 text-center text-xs text-muted">
              +{rest} more —{" "}
              <Link href={`/school/attendance?${q}`} className="font-medium text-teal no-underline hover:underline">
                view in attendance
              </Link>
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
