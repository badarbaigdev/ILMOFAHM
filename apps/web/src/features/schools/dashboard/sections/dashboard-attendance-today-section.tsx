import { DashboardSectionError } from "@/features/schools/dashboard/dashboard-section-error";
import { loadDashboardCoreLists } from "@/features/schools/dashboard/dashboard-loaders";
import type { DashboardStreamContext } from "@/features/schools/dashboard/dashboard-stream-context";
import { DashboardAttendanceTodayBlock } from "@/features/schools/dashboard/role-school-dashboard-parts";

export async function DashboardAttendanceTodaySection({ ctx }: { ctx: DashboardStreamContext }) {
  if (!ctx.loadAttendance) {
    return null;
  }
  try {
    const core = await loadDashboardCoreLists(ctx.schoolId, ctx.today, ctx.role, ctx.userId, {
      loadStudents: ctx.loadStudents,
      loadTeachers: ctx.loadTeachers,
      loadFees: ctx.loadFees,
      loadAttendance: ctx.loadAttendance,
    });
    const q = `school=${ctx.schoolId}`;
    return <DashboardAttendanceTodayBlock q={q} today={ctx.today} attendanceDay={core.attendanceDay} />;
  } catch {
    return <DashboardSectionError title="Attendance summary could not load" />;
  }
}
