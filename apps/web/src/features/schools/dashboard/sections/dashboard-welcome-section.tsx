import { DashboardWelcomeBanner } from "@/features/schools/dashboard/dashboard-welcome";
import { DashboardSectionError } from "@/features/schools/dashboard/dashboard-section-error";
import { loadDashboardWelcomeData } from "@/features/schools/dashboard/dashboard-loaders";
import type { DashboardStreamContext } from "@/features/schools/dashboard/dashboard-stream-context";
import { getRequestUser } from "@/lib/supabase/request-session";

export async function DashboardWelcomeSection({ ctx }: { ctx: DashboardStreamContext }) {
  try {
    const user = await getRequestUser();
    const emailName = user?.email?.split("@")[0] || "there";
    const { profileLabel, ownerPlanVariant } = await loadDashboardWelcomeData(ctx.userId, ctx.role, ctx.schoolId);
    const displayName = profileLabel || emailName;

    return (
      <DashboardWelcomeBanner
        displayName={displayName}
        roleLabel={ctx.role}
        schoolName={ctx.schoolName}
        schoolStatus={ctx.schoolStatus}
        ownerPlanVariant={ownerPlanVariant}
      />
    );
  } catch {
    return <DashboardSectionError title="Welcome section could not load" />;
  }
}
