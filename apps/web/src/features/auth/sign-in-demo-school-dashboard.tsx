import {
  DonutChart,
  StatCard,
  buildSlices,
} from "@/features/platform/ui/dashboard-charts";
import {
  ATTENDANCE_STATUS_LABELS,
  type AttendanceStatus,
} from "@/features/schools/attendance/validate";
import {
  primaryStatusEntries,
  type SchoolAttendanceDaySummary,
} from "@/features/schools/attendance/summary";
import { DashboardAbsentContactsPanel } from "@/features/schools/dashboard/dashboard-absent-contacts-panel";
import { DashboardInsightPanels } from "@/features/schools/dashboard/dashboard-insight-panels";
import type {
  AbsentStudentParentContactRow,
  DashboardEventRow,
  DashboardNoticeRow,
  FacultyOnLeaveRow,
} from "@/features/schools/dashboard/dashboard-insights.shared";
import { StatusBadge } from "@/features/schools/ui/data-table";

const DEMO_SCHOOL_ID = "00000000-0000-4000-8000-00000000demo";
const SCHOOL_NAME = "Hamza School and Academy";

const attendanceDay: SchoolAttendanceDaySummary = {
  date: "2026-03-15",
  draftSessions: 1,
  submittedSessions: 14,
  markedStudents: 468,
  presentRate: 94,
  byStatus: {
    present: 412,
    absent: 18,
    late: 12,
    excused: 6,
    half_day: 4,
    leave: 3,
    total: 468,
  },
};

const studentStatus = { active: 462, withdrawn: 18, archived: 6 };

const facultyOnLeave: FacultyOnLeaveRow[] = [
  {
    id: "1",
    name: "Sana Mahmood",
    leaveFrom: "2026-03-14",
    leaveTo: "2026-03-18",
    reason: "Medical leave",
  },
];

const upcomingEvents: DashboardEventRow[] = [
  {
    id: "e1",
    title: "Grade 10 — Mid-term mathematics",
    dateIso: "2026-03-22",
    kind: "exam",
    subtitle: "Morning session · Halls A–C",
  },
  {
    id: "e2",
    title: "Spring break",
    dateIso: "2026-03-28",
    kind: "holiday",
    subtitle: "School closed · resumes 7 Apr",
  },
];

const notices: DashboardNoticeRow[] = [
  {
    id: "n1",
    title: "Sports day registration",
    body: "House captains should submit participant lists by Thursday.",
    postedAt: "2026-03-14T09:30:00.000Z",
  },
];

const absentParentContacts: AbsentStudentParentContactRow[] = [
  {
    studentId: "s1",
    studentName: "Ali Raza",
    classLabel: "Grade 7 · B",
    attendanceStatus: "absent",
    guardianName: "Hassan Raza",
    phone: "+92 300 8821144",
    extraPhones: [],
  },
  {
    studentId: "s2",
    studentName: "Mariam Noor",
    classLabel: "Grade 4 · A",
    attendanceStatus: "late",
    guardianName: "Ayesha Noor",
    phone: "+92 321 4450098",
    extraPhones: ["+92 333 1100223"],
  },
];

function formatMoney(amount: string): string {
  const n = Number(amount);
  if (Number.isNaN(n)) return amount;
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(n);
}

/** Static replica of the owner/manager school dashboard for the sign-in hero. */
export function SignInDemoSchoolDashboard({
  compact = false,
}: {
  compact?: boolean;
} = {}) {
  const todayLabel = "Sunday, 15 March 2026";
  const attendanceSlices = buildSlices(
    primaryStatusEntries(attendanceDay.byStatus)
      .filter((entry) => entry.value > 0)
      .map((entry) => ({
        id: entry.status,
        label: ATTENDANCE_STATUS_LABELS[entry.status as AttendanceStatus],
        value: entry.value,
      })),
  );

  const presentCount =
    attendanceDay.byStatus.present +
    attendanceDay.byStatus.late +
    attendanceDay.byStatus.half_day;

  return (
    <div
      className={`p-0.5 ${compact ? "space-y-2.5 min-w-[36rem]" : "min-w-[42rem] space-y-4"}`}
    >
      <section
        aria-hidden
        className="rounded-2xl border border-line bg-gradient-to-br from-paper-elevated via-paper-elevated to-teal/5 px-4 py-4 shadow-sm sm:px-5"
      >
        <p className="text-[0.65rem] font-semibold tracking-[0.18em] text-teal uppercase">
          Good afternoon
        </p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">
          Welcome, Hamza
        </h2>
        <p className="mt-1 text-sm text-muted">
          {SCHOOL_NAME}
          <span className="mx-2 text-line">·</span>
          <span className="capitalize">owner</span>
        </p>
      </section>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-teal uppercase">
            Dashboard
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">
            {SCHOOL_NAME}
          </h2>
          <p className="mt-1 text-sm text-muted">
            <StatusBadge status="active" />
            <span className="mx-2 text-line">·</span>
            owner
            <span className="mx-2 text-line">·</span>
            {todayLabel}
          </p>
        </div>
        <span className="rounded-md bg-teal px-3 py-2 text-sm font-medium text-white">
          Take attendance
        </span>
      </div>

      <section
        aria-label="Key metrics"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Students"
          value={486}
          hint="472 enrolled"
          tone="info"
        />
        <StatCard
          label="Present today"
          value={presentCount}
          hint="94% of marked"
          tone="ok"
        />
        <StatCard
          label="Absent today"
          value={attendanceDay.byStatus.absent + attendanceDay.byStatus.excused}
          hint="18 absent · 6 excused"
          tone="warn"
        />
        <StatCard
          label="Draft registers"
          value={1}
          hint="Sessions to submit"
          tone="warn"
        />
      </section>

      <section
        aria-label="Today attendance summary"
        className="rounded-2xl border border-line bg-paper-elevated p-5"
      >
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">Attendance today</h3>
            <p className="mt-1 text-sm text-muted">
              468 students marked · 1 draft · 14 submitted
            </p>
          </div>
          <span className="text-sm text-teal">Open attendance</span>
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

      <section className="grid gap-4 lg:grid-cols-3">
        <DonutChart
          title="Attendance mix"
          slices={attendanceSlices}
          centerLabel="Today"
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
        />
        <section className="rounded-2xl border border-line bg-paper-elevated p-5">
          <h3 className="text-sm font-semibold text-ink">Quick links</h3>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {[
              { label: "Take attendance", hint: "1 draft" },
              { label: "Students", hint: "486" },
              { label: "Teachers", hint: "38" },
              { label: "Fees", hint: formatMoney("285000") },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-xl border border-line bg-paper px-3 py-3"
              >
                <p className="text-sm font-medium text-ink">{card.label}</p>
                <p className="mt-1 text-xs text-muted">{card.hint}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted">
            Fees due {formatMoney("412000")} · Teachers 38
          </p>
        </section>
      </section>

      <DashboardInsightPanels
        facultyOnLeave={facultyOnLeave}
        upcomingEvents={upcomingEvents}
        notices={notices}
      />

      {compact ? (
        <section className="rounded-2xl border border-line bg-paper-elevated p-4">
          <h3 className="text-sm font-semibold text-ink">
            Absent & late — parent contacts
          </h3>
          <p className="mt-1 text-xs text-muted">
            2 students · guardian numbers ready for outreach
          </p>
        </section>
      ) : (
        <DashboardAbsentContactsPanel
          schoolId={DEMO_SCHOOL_ID}
          dateLabel={todayLabel}
          rows={absentParentContacts}
        />
      )}
    </div>
  );
}
