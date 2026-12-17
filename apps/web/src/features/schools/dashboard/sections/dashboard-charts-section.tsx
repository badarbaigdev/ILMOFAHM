import { DonutChart, buildSlices } from "@/features/platform/ui/dashboard-charts";
import { primaryStatusEntries } from "@/features/schools/attendance/summary";
import { ATTENDANCE_STATUS_LABELS } from "@/features/schools/attendance/validate";
import { DashboardSectionError } from "@/features/schools/dashboard/dashboard-section-error";
import { loadDashboardCoreLists } from "@/features/schools/dashboard/dashboard-loaders";
import type { DashboardStreamContext } from "@/features/schools/dashboard/dashboard-stream-context";
import { formatDashboardMoney } from "@/features/schools/dashboard/format-dashboard-money";
import { DashboardQuickLinksBlock } from "@/features/schools/dashboard/role-school-dashboard-parts";

export async function DashboardManagerChartsSection({ ctx }: { ctx: DashboardStreamContext }) {
  try {
    const core = await loadDashboardCoreLists(ctx.schoolId, ctx.today, ctx.role, ctx.userId, {
      loadStudents: ctx.loadStudents,
      loadTeachers: ctx.loadTeachers,
      loadFees: ctx.loadFees,
      loadAttendance: ctx.loadAttendance,
    });
    const q = `school=${ctx.schoolId}`;
    const formatMoney = formatDashboardMoney;
    const attendanceSlices = buildSlices(
      primaryStatusEntries(core.attendanceDay.byStatus)
        .filter((entry) => entry.value > 0)
        .map((entry) => ({
          id: entry.status,
          label: ATTENDANCE_STATUS_LABELS[entry.status],
          value: entry.value,
        })),
    );
    const shortcuts = [
      {
        href: `/school/attendance?${q}&date=${ctx.today}`,
        label: "Take attendance",
        hint: core.attendanceOpen ? `${core.attendanceOpen} pending` : "Mark today",
      },
      { href: `/school/students?${q}`, label: "Students", hint: `${core.studentCount}` },
      { href: `/school/teachers?${q}`, label: "Teachers", hint: `${core.teacherCount}` },
      { href: `/school/fees?${q}`, label: "Fees", hint: formatMoney(core.feeSummary.due) },
      { href: `/school/members?${q}`, label: "Staff", hint: "Invite" },
    ];

    return (
      <section className="mt-4 grid gap-4 lg:grid-cols-3">
        <DonutChart title="Attendance mix" slices={attendanceSlices} centerLabel="Today" emptyLabel="Mark attendance to see today’s mix." />
        <DonutChart
          title="Student status"
          slices={buildSlices(
            Object.entries(core.studentStatus).map(([status, value]) => ({
              id: status,
              label: status,
              value,
            })),
          )}
          centerLabel="Students"
          emptyLabel="Add students to see the mix."
        />
        <DashboardQuickLinksBlock shortcuts={shortcuts} footer={`Fees due ${formatMoney(core.feeSummary.due)} · Teachers ${core.teacherCount}`} />
      </section>
    );
  } catch {
    return <DashboardSectionError title="Charts could not load" />;
  }
}

export async function DashboardAccountantLinksSection({ ctx }: { ctx: DashboardStreamContext }) {
  try {
    const core = await loadDashboardCoreLists(ctx.schoolId, ctx.today, ctx.role, ctx.userId, {
      loadStudents: ctx.loadStudents,
      loadTeachers: false,
      loadFees: ctx.loadFees,
      loadAttendance: false,
    });
    const q = `school=${ctx.schoolId}`;
    const formatMoney = formatDashboardMoney;
    const shortcuts = [
      { href: `/school/fees?${q}`, label: "Fee collection", hint: formatMoney(core.feeSummary.collected) },
      { href: `/school/students?${q}`, label: "Students (fees)", hint: "Lookup" },
    ];
    return (
      <section className="mt-4">
        <DashboardQuickLinksBlock shortcuts={shortcuts} footer="Financial reports live under Fees." />
      </section>
    );
  } catch {
    return <DashboardSectionError title="Quick links could not load" />;
  }
}
