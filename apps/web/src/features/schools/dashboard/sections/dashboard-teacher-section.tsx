import { DashboardSectionError } from "@/features/schools/dashboard/dashboard-section-error";
import { loadDashboardCoreLists } from "@/features/schools/dashboard/dashboard-loaders";
import type { DashboardStreamContext } from "@/features/schools/dashboard/dashboard-stream-context";
import {
  DashboardQuickLinksBlock,
  DashboardTeacherClassesBlock,
  DashboardTeacherMetricGrid,
} from "@/features/schools/dashboard/role-school-dashboard-parts";

export async function DashboardTeacherClassesSection({ ctx }: { ctx: DashboardStreamContext }) {
  try {
    const core = await loadDashboardCoreLists(ctx.schoolId, ctx.today, ctx.role, ctx.userId, {
      loadStudents: ctx.loadStudents,
      loadTeachers: false,
      loadFees: false,
      loadAttendance: ctx.loadAttendance,
    });
    return <DashboardTeacherClassesBlock schoolId={ctx.schoolId} teacherAssignments={core.teacherAssignments} />;
  } catch {
    return <DashboardSectionError title="Your classes could not load" />;
  }
}

export async function DashboardTeacherMetricsSection({ ctx }: { ctx: DashboardStreamContext }) {
  try {
    const core = await loadDashboardCoreLists(ctx.schoolId, ctx.today, ctx.role, ctx.userId, {
      loadStudents: ctx.loadStudents,
      loadTeachers: false,
      loadFees: false,
      loadAttendance: ctx.loadAttendance,
    });
    const q = `school=${ctx.schoolId}`;
    return (
      <DashboardTeacherMetricGrid
        q={q}
        today={ctx.today}
        studentCount={core.studentCount}
        enrolmentCount={core.enrolmentCount}
        attendanceDay={core.attendanceDay}
        attendanceOpen={core.attendanceOpen}
      />
    );
  } catch {
    return <DashboardSectionError title="Metrics could not load" />;
  }
}

export async function DashboardTeacherQuickLinksSection({ ctx }: { ctx: DashboardStreamContext }) {
  try {
    const core = await loadDashboardCoreLists(ctx.schoolId, ctx.today, ctx.role, ctx.userId, {
      loadStudents: ctx.loadStudents,
      loadTeachers: false,
      loadFees: false,
      loadAttendance: ctx.loadAttendance,
    });
    const q = `school=${ctx.schoolId}`;
    const assigned = core.teacherAssignments.length;
    const shortcuts = [
      {
        href: `/school/attendance?${q}&date=${ctx.today}`,
        label: "Take attendance",
        hint: core.attendanceOpen ? `${core.attendanceOpen} draft` : "Today",
      },
      { href: `/school/students?${q}`, label: "My students", hint: `${core.studentCount} visible` },
      { href: `/school/guardians?${q}`, label: "Guardians", hint: "Contacts" },
      {
        href: `/school/academic?${q}`,
        label: "Classes",
        hint: `${assigned} section${assigned === 1 ? "" : "s"}`,
      },
    ];
    return (
      <section className="mt-4">
        <DashboardQuickLinksBlock shortcuts={shortcuts} footer={`${core.enrolmentCount} enrolled in your classes`} />
      </section>
    );
  } catch {
    return <DashboardSectionError title="Quick links could not load" />;
  }
}
