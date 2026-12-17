import type { SchoolRecord } from "@/features/schools/context";
import { SchoolGettingStartedBanner } from "@/features/schools/dashboard/getting-started-banner";
import { DashboardSectionError } from "@/features/schools/dashboard/dashboard-section-error";
import { loadDashboardCoreLists, loadDashboardSetupBanners } from "@/features/schools/dashboard/dashboard-loaders";
import type { DashboardStreamContext } from "@/features/schools/dashboard/dashboard-stream-context";
import { SchoolSetupGuideResumeBanner } from "@/features/schools/setup-guide/resume-banner";
import { isSetupGuideComplete } from "@/features/schools/setup-guide/steps";
import { schoolRoleHasPermission } from "@/features/schools/permissions";

export async function DashboardSetupBannersSection({ ctx, school }: { ctx: DashboardStreamContext; school: SchoolRecord }) {
  if (!ctx.canManage) {
    return null;
  }
  try {
    const core = await loadDashboardCoreLists(ctx.schoolId, ctx.today, ctx.role, ctx.userId, {
      loadStudents: ctx.loadStudents,
      loadTeachers: ctx.loadTeachers,
      loadFees: ctx.loadFees,
      loadAttendance: ctx.loadAttendance,
    });
    const { setupGuideProgress, hasAcademicYear, hasGrade, hasSection } = await loadDashboardSetupBanners(
      ctx.schoolId,
      school,
      { loadSetupGuide: ctx.loadSetupGuide, loadAcademicBanner: ctx.loadAcademicBanner },
      { students: core.students, teachers: core.teachers, enrolments: core.enrolments },
    );

    return (
      <>
        {setupGuideProgress && !isSetupGuideComplete(setupGuideProgress) ? (
          <SchoolSetupGuideResumeBanner schoolId={ctx.schoolId} progress={setupGuideProgress} />
        ) : null}
        <SchoolGettingStartedBanner
          schoolId={ctx.schoolId}
          hasAcademicYear={hasAcademicYear}
          hasGrade={hasGrade}
          hasSection={hasSection}
          showQuickSetup={schoolRoleHasPermission(ctx.role, "academic.manage")}
        />
      </>
    );
  } catch {
    return <DashboardSectionError title="Setup reminders could not load" />;
  }
}
