import { listSchoolGrades, listSchoolSections } from "@/features/schools/academic/queries";
import { DashboardAbsentContactsPanel } from "@/features/schools/dashboard/dashboard-absent-contacts-panel";
import { DashboardSectionError } from "@/features/schools/dashboard/dashboard-section-error";
import { loadDashboardAbsentContacts, loadDashboardCoreLists } from "@/features/schools/dashboard/dashboard-loaders";
import type { DashboardStreamContext } from "@/features/schools/dashboard/dashboard-stream-context";
import { buildClassAttendanceBySection } from "@/features/schools/dashboard/dashboard-insights.shared";
import { getRequestSupabase } from "@/lib/supabase/request-session";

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
    const supabase = await getRequestSupabase();
    const [rows, grades, sections] = await Promise.all([
      loadDashboardAbsentContacts(ctx.schoolId, ctx.today, {
        marks: core.dayMarks,
        sessions: core.daySessions,
        students: core.students,
      }),
      listSchoolGrades(supabase, ctx.schoolId),
      listSchoolSections(supabase, ctx.schoolId),
    ]);
    const sessionStatusById = new Map(core.daySessions.map((s) => [s.id, s.status]));
    const classAttendance = buildClassAttendanceBySection({
      marks: core.dayMarks,
      sessions: core.daySessions,
      sections,
      grades,
      requireSubmittedSessions: true,
      sessionStatusById,
    });
    return <DashboardAbsentContactsPanel schoolId={ctx.schoolId} dateLabel={ctx.todayLabel} rows={rows} classAttendance={classAttendance} />;
  } catch {
    return <DashboardSectionError title="Absent student contacts could not load" />;
  }
}
