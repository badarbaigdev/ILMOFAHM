import Link from "next/link";

import {
  DonutChart,
  StatCard,
  buildSlices,
} from "@/features/platform/ui/dashboard-charts";
import type { SchoolRole } from "@/features/schools/authorization";
import {
  primaryStatusEntries,
  type SchoolAttendanceDaySummary,
} from "@/features/schools/attendance/summary";
import {
  ATTENDANCE_STATUS_LABELS,
  type AttendanceStatus,
} from "@/features/schools/attendance/validate";
import { DashboardInsightPanels } from "@/features/schools/dashboard/dashboard-insight-panels";
import { DashboardAbsentContactsPanel } from "@/features/schools/dashboard/dashboard-absent-contacts-panel";
import type {
  AbsentStudentParentContactRow,
  DashboardEventRow,
  DashboardNoticeRow,
  FacultyOnLeaveRow,
} from "@/features/schools/dashboard/dashboard-insights";
import type { TeacherSectionAssignmentRow } from "@/features/schools/teacher-assignments/queries";
import { StatusBadge } from "@/features/schools/ui/data-table";

type DashboardProps = {
  role: SchoolRole;
  schoolId: string;
  schoolName: string;
  schoolStatus: string;
  todayLabel: string;
  today: string;
  studentCount: number;
  enrolmentCount: number;
  teacherCount: number;
  feeDue: string;
  feeCollected: string;
  feeOverdue: string;
  attendanceOpen: number;
  attendanceDay: SchoolAttendanceDaySummary;
  studentStatus: Record<string, number>;
  teacherAssignments: TeacherSectionAssignmentRow[];
  formatMoney: (amount: string) => string;
  facultyOnLeave: FacultyOnLeaveRow[];
  upcomingEvents: DashboardEventRow[];
  notices: DashboardNoticeRow[];
  absentParentContacts: AbsentStudentParentContactRow[];
};

export function RoleSchoolDashboard(props: DashboardProps) {
  const { role } = props;
  if (role === "teacher") {
    return <TeacherSchoolDashboard {...props} />;
  }
  if (role === "accountant") {
    return <AccountantSchoolDashboard {...props} />;
  }
  return <ManagerSchoolDashboard {...props} />;
}

function DashboardHeader({
  schoolName,
  schoolStatus,
  role,
  todayLabel,
  primaryAction,
}: {
  schoolName: string;
  schoolStatus: string;
  role: string;
  todayLabel: string;
  primaryAction?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-teal uppercase">
          Dashboard
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
          {schoolName}
        </h1>
        <p className="mt-1 text-sm text-muted">
          <StatusBadge status={schoolStatus} />
          <span className="mx-2 text-line">·</span>
          {role}
          <span className="mx-2 text-line">·</span>
          {todayLabel}
        </p>
      </div>
      {primaryAction ? (
        <Link
          href={primaryAction.href}
          className="rounded-md bg-teal px-3 py-2 text-sm font-medium text-white no-underline"
        >
          {primaryAction.label}
        </Link>
      ) : null}
    </div>
  );
}

function ManagerSchoolDashboard(props: DashboardProps) {
  const {
    schoolId,
    schoolName,
    schoolStatus,
    role,
    todayLabel,
    today,
    studentCount,
    enrolmentCount,
    teacherCount,
    feeDue,
    attendanceOpen,
    attendanceDay,
    studentStatus,
    formatMoney,
    facultyOnLeave,
    upcomingEvents,
    notices,
    absentParentContacts,
  } = props;
  const q = `school=${schoolId}`;
  const attendanceSlices = buildSlices(
    primaryStatusEntries(attendanceDay.byStatus)
      .filter((entry) => entry.value > 0)
      .map((entry) => ({
        id: entry.status,
        label: ATTENDANCE_STATUS_LABELS[entry.status],
        value: entry.value,
      })),
  );

  const shortcuts = [
    {
      href: `/school/attendance?${q}&date=${today}`,
      label: "Take attendance",
      hint: attendanceOpen ? `${attendanceOpen} draft` : "Open register",
    },
    {
      href: `/school/students?${q}`,
      label: "Students",
      hint: `${studentCount}`,
    },
    {
      href: `/school/teachers?${q}`,
      label: "Teachers",
      hint: `${teacherCount}`,
    },
    {
      href: `/school/fees?${q}`,
      label: "Fees",
      hint: formatMoney(feeDue),
    },
    {
      href: `/school/members?${q}`,
      label: "Staff & roles",
      hint: "Invite",
    },
  ];

  return (
    <>
      <DashboardHeader
        schoolName={schoolName}
        schoolStatus={schoolStatus}
        role={role}
        todayLabel={todayLabel}
        primaryAction={{
          href: `/school/attendance?${q}&date=${today}`,
          label: "Take attendance",
        }}
      />
      <MetricGrid
        q={q}
        today={today}
        studentCount={studentCount}
        enrolmentCount={enrolmentCount}
        attendanceDay={attendanceDay}
        attendanceOpen={attendanceOpen}
      />
      <AttendanceSection q={q} today={today} attendanceDay={attendanceDay} />
      <section className="mt-4 grid gap-4 lg:grid-cols-3">
        <DonutChart
          title="Attendance mix"
          slices={attendanceSlices}
          centerLabel="Today"
          emptyLabel="Mark attendance to see today’s mix."
        />
        <DonutChart
          title="Student status"
          slices={buildSlices(
            Object.entries(studentStatus).map(([status, value]) => ({
              id: status,
              label: status,
              value,
            })),
          )}
          centerLabel="Students"
          emptyLabel="Add students to see the mix."
        />
        <QuickLinks
          shortcuts={shortcuts}
          footer={`Fees due ${formatMoney(feeDue)} · Teachers ${teacherCount}`}
        />
      </section>
      <DashboardInsightPanels
        facultyOnLeave={props.facultyOnLeave}
        upcomingEvents={props.upcomingEvents}
        notices={props.notices}
      />
      <DashboardAbsentContactsPanel
        schoolId={schoolId}
        dateLabel={todayLabel}
        rows={absentParentContacts}
      />
    </>
  );
}

function TeacherSchoolDashboard({
  schoolId,
  schoolName,
  schoolStatus,
  role,
  todayLabel,
  today,
  studentCount,
  enrolmentCount,
  attendanceDay,
  attendanceOpen,
  teacherAssignments,
  facultyOnLeave,
  upcomingEvents,
  notices,
}: DashboardProps) {
  const q = `school=${schoolId}`;
  const assigned = teacherAssignments.length;
  const shortcuts = [
    {
      href: `/school/attendance?${q}&date=${today}`,
      label: "Take attendance",
      hint: attendanceOpen ? `${attendanceOpen} draft` : "Today",
    },
    {
      href: `/school/students?${q}`,
      label: "My students",
      hint: `${studentCount} visible`,
    },
    {
      href: `/school/guardians?${q}`,
      label: "Guardians",
      hint: "Contacts",
    },
    {
      href: `/school/academic?${q}`,
      label: "Classes",
      hint: `${assigned} section${assigned === 1 ? "" : "s"}`,
    },
  ];

  return (
    <>
      <DashboardHeader
        schoolName={schoolName}
        schoolStatus={schoolStatus}
        role={role}
        todayLabel={todayLabel}
        primaryAction={{
          href: `/school/attendance?${q}&date=${today}`,
          label: "Take attendance",
        }}
      />
      {assigned === 0 ? (
        <p
          role="status"
          className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          No class assignments yet. Ask your school principal to assign sections
          under Staff & roles → Class assignments.
        </p>
      ) : null}
      <section
        aria-label="Assigned classes"
        className="mt-4 rounded-2xl border border-line bg-paper-elevated p-5"
      >
        <h2 className="text-sm font-semibold text-ink">Your classes</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {teacherAssignments.map((a) => (
            <li
              key={a.sectionId}
              className="rounded-lg border border-line bg-paper px-3 py-1.5 text-sm text-ink"
            >
              {a.gradeName} · {a.sectionName}
            </li>
          ))}
        </ul>
      </section>
      <MetricGrid
        q={q}
        today={today}
        studentCount={studentCount}
        enrolmentCount={enrolmentCount}
        attendanceDay={attendanceDay}
        attendanceOpen={attendanceOpen}
      />
      <AttendanceSection q={q} today={today} attendanceDay={attendanceDay} />
      <section className="mt-4">
        <QuickLinks
          shortcuts={shortcuts}
          footer={`${enrolmentCount} enrolled in your classes`}
        />
      </section>
      <DashboardInsightPanels
        facultyOnLeave={facultyOnLeave}
        upcomingEvents={upcomingEvents}
        notices={notices}
      />
    </>
  );
}

function AccountantSchoolDashboard({
  schoolId,
  schoolName,
  schoolStatus,
  role,
  todayLabel,
  feeDue,
  feeCollected,
  feeOverdue,
  formatMoney,
  facultyOnLeave,
  upcomingEvents,
  notices,
}: DashboardProps) {
  const q = `school=${schoolId}`;
  const shortcuts = [
    {
      href: `/school/fees?${q}`,
      label: "Fee collection",
      hint: formatMoney(feeCollected),
    },
    {
      href: `/school/students?${q}`,
      label: "Students (fees)",
      hint: "Lookup",
    },
  ];

  return (
    <>
      <DashboardHeader
        schoolName={schoolName}
        schoolStatus={schoolStatus}
        role={role}
        todayLabel={todayLabel}
        primaryAction={{
          href: `/school/fees?${q}`,
          label: "Open fees",
        }}
      />
      <section
        aria-label="Fee metrics"
        className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Collected (all)"
          value={formatMoney(feeCollected)}
          hint="Recorded payments"
          href={`/school/fees?${q}`}
          tone="ok"
        />
        <StatCard
          label="Outstanding"
          value={formatMoney(feeDue)}
          hint="Open charges"
          href={`/school/fees?${q}`}
          tone="warn"
        />
        <StatCard
          label="Overdue"
          value={formatMoney(feeOverdue)}
          hint="Past due"
          href={`/school/fees?${q}`}
          tone={Number(feeOverdue) > 0 ? "warn" : "default"}
        />
        <StatCard
          label="Fee module"
          value="→"
          hint="Vouchers & receipts"
          href={`/school/fees?${q}`}
          tone="info"
        />
      </section>
      <section className="mt-4">
        <QuickLinks
          shortcuts={shortcuts}
          footer="Financial reports live under Fees."
        />
      </section>
      <DashboardInsightPanels
        facultyOnLeave={facultyOnLeave}
        upcomingEvents={upcomingEvents}
        notices={notices}
      />
    </>
  );
}

function MetricGrid({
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
    <section
      aria-label="Key metrics"
      className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      <StatCard
        label="Students"
        value={studentCount}
        hint={`${enrolmentCount} enrolled`}
        href={`/school/students?${q}`}
        tone="info"
      />
      <StatCard
        label="Present today"
        value={
          attendanceDay.byStatus.present +
          attendanceDay.byStatus.late +
          attendanceDay.byStatus.half_day
        }
        hint={
          attendanceDay.presentRate != null
            ? `${attendanceDay.presentRate}% of marked`
            : "No marks yet"
        }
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

function AttendanceSection({
  q,
  today,
  attendanceDay,
}: {
  q: string;
  today: string;
  attendanceDay: SchoolAttendanceDaySummary;
}) {
  return (
    <section
      aria-label="Today attendance summary"
      className="mt-4 rounded-2xl border border-line bg-paper-elevated p-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-ink">Attendance today</h2>
          <p className="mt-1 text-sm text-muted">
            {attendanceDay.markedStudents > 0
              ? `${attendanceDay.markedStudents} students marked · ${attendanceDay.draftSessions} draft · ${attendanceDay.submittedSessions} submitted`
              : "No registers opened for today yet."}
          </p>
        </div>
        <Link
          href={`/school/attendance?${q}&date=${today}`}
          className="text-sm text-teal no-underline hover:underline"
        >
          Open attendance
        </Link>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-5">
        {primaryStatusEntries(attendanceDay.byStatus).map(
          ({ status, value }) => (
            <div
              key={status}
              className="rounded-xl border border-line bg-paper px-3 py-3"
            >
              <p className="text-[0.65rem] font-semibold tracking-wide text-muted uppercase">
                {ATTENDANCE_STATUS_LABELS[status as AttendanceStatus]}
              </p>
              <p className="mt-1 text-2xl font-semibold text-ink">{value}</p>
            </div>
          ),
        )}
      </div>
    </section>
  );
}

function QuickLinks({
  shortcuts,
  footer,
}: {
  shortcuts: { href: string; label: string; hint: string }[];
  footer?: string;
}) {
  return (
    <section className="rounded-2xl border border-line bg-paper-elevated p-5">
      <h2 className="text-sm font-semibold text-ink">Quick links</h2>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {shortcuts.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="card-interactive rounded-xl border border-line bg-paper px-3 py-3 no-underline"
          >
            <p className="text-sm font-medium text-ink">{card.label}</p>
            <p className="mt-1 text-xs text-muted">{card.hint}</p>
          </Link>
        ))}
      </div>
      {footer ? <p className="mt-4 text-xs text-muted">{footer}</p> : null}
    </section>
  );
}
