import Link from "next/link";

import { StatCard } from "@/features/platform/ui/dashboard-charts";
import { primaryStatusEntries, type SchoolAttendanceDaySummary } from "@/features/schools/attendance/summary";
import { ATTENDANCE_STATUS_LABELS, type AttendanceStatus } from "@/features/schools/attendance/validate";
import type { TeacherSectionAssignmentRow } from "@/features/schools/teacher-assignments/queries";

export function DashboardAttendanceTodayBlock({ q, today, attendanceDay }: { q: string; today: string; attendanceDay: SchoolAttendanceDaySummary }) {
  return (
    <section aria-label="Today attendance summary" className="mt-4 rounded-2xl border border-line bg-paper-elevated p-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-ink">Attendance today</h2>
          <p className="mt-1 text-sm text-muted">
            {attendanceDay.markedStudents > 0
              ? `${attendanceDay.markedStudents} students marked · ${attendanceDay.draftSessions} in progress · ${attendanceDay.submittedSessions} submitted`
              : "No class attendance started for today yet."}
          </p>
        </div>
        <Link href={`/school/attendance?${q}&date=${today}`} className="text-sm text-teal no-underline hover:underline">
          Open attendance
        </Link>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-5">
        {primaryStatusEntries(attendanceDay.byStatus).map(({ status, value }) => (
          <div key={status} className="rounded-xl border border-line bg-paper px-3 py-3">
            <p className="text-[0.65rem] font-semibold tracking-wide text-muted uppercase">{ATTENDANCE_STATUS_LABELS[status as AttendanceStatus]}</p>
            <p className="mt-1 text-2xl font-semibold text-ink">{value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function DashboardQuickLinksBlock({ shortcuts, footer }: { shortcuts: { href: string; label: string; hint: string }[]; footer?: string }) {
  return (
    <section className="rounded-2xl border border-line bg-paper-elevated p-5">
      <h2 className="text-sm font-semibold text-ink">Quick links</h2>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {shortcuts.map((card) => (
          <Link key={card.href} href={card.href} className="card-interactive rounded-xl border border-line bg-paper px-3 py-3 no-underline">
            <p className="text-sm font-medium text-ink">{card.label}</p>
            <p className="mt-1 text-xs text-muted">{card.hint}</p>
          </Link>
        ))}
      </div>
      {footer ? <p className="mt-4 text-xs text-muted">{footer}</p> : null}
    </section>
  );
}

export function DashboardTeacherMetricGrid({
  q,
  today,
  studentCount,
  enrolmentCount,
  attendanceDay,
  attendanceOpen,
}: {
  q: string;
  today: string;
  studentCount: number;
  enrolmentCount: number;
  attendanceDay: SchoolAttendanceDaySummary;
  attendanceOpen: number;
}) {
  return (
    <section aria-label="Key metrics" className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Students" value={studentCount} hint={`${enrolmentCount} enrolled`} href={`/school/students?${q}`} tone="info" />
      <StatCard
        label="Present today"
        value={attendanceDay.byStatus.present + attendanceDay.byStatus.late + attendanceDay.byStatus.half_day}
        hint={attendanceDay.presentRate != null ? `${attendanceDay.presentRate}% of marked` : "No marks yet"}
        href={`/school/attendance?${q}&date=${today}`}
        tone="ok"
      />
      <StatCard
        label="Absent today"
        value={attendanceDay.byStatus.absent + attendanceDay.byStatus.excused}
        hint={`${attendanceDay.byStatus.absent} absent · ${attendanceDay.byStatus.excused} excused`}
        href={`/school/attendance?${q}&date=${today}`}
        tone={attendanceDay.byStatus.absent > 0 ? "warn" : "default"}
      />
      <StatCard
        label="Draft registers"
        value={attendanceOpen}
        hint="Sessions to submit"
        href={`/school/attendance?${q}`}
        tone={attendanceOpen > 0 ? "warn" : "default"}
      />
    </section>
  );
}

export function DashboardTeacherClassesBlock({
  schoolId,
  teacherAssignments,
}: {
  schoolId: string;
  teacherAssignments: TeacherSectionAssignmentRow[];
}) {
  const assigned = teacherAssignments.length;
  return (
    <>
      {assigned === 0 ? (
        <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          You are not linked to any classes yet. Ask your school office to open{" "}
          <a href={`/school/members?school=${schoolId}`} className="font-medium text-amber-950 underline-offset-2 hover:underline">
            Staff
          </a>{" "}
          and assign you to the sections you teach.
        </p>
      ) : null}
      <section aria-label="Assigned classes" className="mt-4 rounded-2xl border border-line bg-paper-elevated p-5">
        <h2 className="text-sm font-semibold text-ink">Your classes</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {teacherAssignments.map((a) => (
            <li key={a.sectionId} className="rounded-lg border border-line bg-paper px-3 py-1.5 text-sm text-ink">
              {a.gradeName} · {a.sectionName}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
