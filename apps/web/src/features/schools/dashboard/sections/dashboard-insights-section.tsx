import { DashboardInsightPanels } from "@/features/schools/dashboard/dashboard-insight-panels";
import { DashboardSectionError } from "@/features/schools/dashboard/dashboard-section-error";
import { loadDashboardInsightsBundle } from "@/features/schools/dashboard/dashboard-loaders";
import type { DashboardStreamContext } from "@/features/schools/dashboard/dashboard-stream-context";

export async function DashboardInsightsSection({ ctx }: { ctx: DashboardStreamContext }) {
  try {
    const { facultyOnLeave, upcomingEvents, notices } = await loadDashboardInsightsBundle(ctx.schoolId, ctx.today);
    return <DashboardInsightPanels facultyOnLeave={facultyOnLeave} upcomingEvents={upcomingEvents} notices={notices} />;
  } catch {
    return <DashboardSectionError title="School updates could not load" />;
  }
}
