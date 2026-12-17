import { DashboardAbsentContactsPanel } from "@/features/schools/dashboard/dashboard-absent-contacts-panel";
import { DashboardSectionError } from "@/features/schools/dashboard/dashboard-section-error";
import { loadDashboardAbsentContacts, loadDashboardCoreLists } from "@/features/schools/dashboard/dashboard-loaders";
import type { DashboardStreamContext } from "@/features/schools/dashboard/dashboard-stream-context";

export async function DashboardAbsentContactsSection({ ctx }: { ctx: DashboardStreamContext }) {
  if (!ctx.loadAbsentPanel) {
    return null;
  }
  try {
    const core = await loadDashboardCoreLists(ctx.schoolId, ctx.today, ctx.role, ctx.userId, {
      loadStudents: ctx.loadStudents,
      loadTeachers: ctx.loadTeachers,
      loadFees: ctx.loadFees,
      loadAttendance: ctx.loadAttendance,
    });
    const rows = await loadDashboardAbsentContacts(ctx.schoolId, ctx.today, {
      marks: core.dayMarks,
      sessions: core.daySessions,
      students: core.students,
    });
    return <DashboardAbsentContactsPanel schoolId={ctx.schoolId} dateLabel={ctx.todayLabel} rows={rows} />;
  } catch {
    return <DashboardSectionError title="Absent student contacts could not load" />;
  }
}
