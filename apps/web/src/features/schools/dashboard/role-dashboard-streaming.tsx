import { Suspense } from "react";

import {
  DashboardAbsentContactsSkeleton,
  DashboardAttendanceTodaySkeleton,
  DashboardChartsSkeleton,
  DashboardInsightsSkeleton,
  DashboardMetricsSkeleton,
  DashboardTeacherClassesSkeleton,
  DashboardWelcomeSkeleton,
} from "@/features/schools/dashboard/dashboard-skeletons";
import type { DashboardStreamContext } from "@/features/schools/dashboard/dashboard-stream-context";
import type { SchoolRecord } from "@/features/schools/context";
import { DashboardAbsentContactsSection } from "@/features/schools/dashboard/sections/dashboard-absent-section";
import { DashboardAttendanceTodaySection } from "@/features/schools/dashboard/sections/dashboard-attendance-today-section";
import { DashboardAccountantLinksSection, DashboardManagerChartsSection } from "@/features/schools/dashboard/sections/dashboard-charts-section";
import { DashboardInsightsSection } from "@/features/schools/dashboard/sections/dashboard-insights-section";
import {
  DashboardAccountantMetricsSection,
  DashboardManagerMetricsSection,
} from "@/features/schools/dashboard/sections/dashboard-manager-metrics-section";
import { DashboardSetupBannersSection } from "@/features/schools/dashboard/sections/dashboard-setup-banners-section";
import {
  DashboardTeacherClassesSection,
  DashboardTeacherMetricsSection,
  DashboardTeacherQuickLinksSection,
} from "@/features/schools/dashboard/sections/dashboard-teacher-section";
import { DashboardWelcomeSection } from "@/features/schools/dashboard/sections/dashboard-welcome-section";

export function RoleDashboardStreaming({ ctx, school }: { ctx: DashboardStreamContext; school: SchoolRecord }) {
  return (
    <>
      <Suspense fallback={<DashboardWelcomeSkeleton />}>
        <DashboardWelcomeSection ctx={ctx} />
      </Suspense>

      <Suspense fallback={null}>
        <DashboardSetupBannersSection ctx={ctx} school={school} />
      </Suspense>

      {ctx.role === "teacher" ? (
        <TeacherDashboardSections ctx={ctx} />
      ) : ctx.role === "accountant" ? (
        <AccountantDashboardSections ctx={ctx} />
      ) : (
        <ManagerDashboardSections ctx={ctx} />
      )}
    </>
  );
}

function ManagerDashboardSections({ ctx }: { ctx: DashboardStreamContext }) {
  return (
    <>
      <Suspense fallback={<DashboardMetricsSkeleton showFinance={ctx.showFinance} showNotify={ctx.canNotifyTeachers} />}>
        <DashboardManagerMetricsSection ctx={ctx} />
      </Suspense>
      <Suspense fallback={<DashboardAttendanceTodaySkeleton />}>
        <DashboardAttendanceTodaySection ctx={ctx} />
      </Suspense>
      <Suspense fallback={<DashboardChartsSkeleton />}>
        <DashboardManagerChartsSection ctx={ctx} />
      </Suspense>
      <Suspense fallback={<DashboardInsightsSkeleton />}>
        <DashboardInsightsSection ctx={ctx} />
      </Suspense>
      <Suspense fallback={<DashboardAbsentContactsSkeleton />}>
        <DashboardAbsentContactsSection ctx={ctx} />
      </Suspense>
    </>
  );
}

function TeacherDashboardSections({ ctx }: { ctx: DashboardStreamContext }) {
  return (
    <>
      <Suspense fallback={<DashboardTeacherClassesSkeleton />}>
        <DashboardTeacherClassesSection ctx={ctx} />
      </Suspense>
      <Suspense fallback={<DashboardMetricsSkeleton />}>
        <DashboardTeacherMetricsSection ctx={ctx} />
      </Suspense>
      <Suspense fallback={<DashboardAttendanceTodaySkeleton />}>
        <DashboardAttendanceTodaySection ctx={ctx} />
      </Suspense>
      <Suspense fallback={<DashboardChartsSkeleton />}>
        <DashboardTeacherQuickLinksSection ctx={ctx} />
      </Suspense>
      <Suspense fallback={<DashboardInsightsSkeleton />}>
        <DashboardInsightsSection ctx={ctx} />
      </Suspense>
    </>
  );
}

function AccountantDashboardSections({ ctx }: { ctx: DashboardStreamContext }) {
  return (
    <>
      <Suspense fallback={<DashboardMetricsSkeleton showFinance />}>
        <DashboardAccountantMetricsSection ctx={ctx} />
      </Suspense>
      <Suspense fallback={<DashboardChartsSkeleton />}>
        <DashboardAccountantLinksSection ctx={ctx} />
      </Suspense>
      <Suspense fallback={<DashboardInsightsSkeleton />}>
        <DashboardInsightsSection ctx={ctx} />
      </Suspense>
    </>
  );
}
