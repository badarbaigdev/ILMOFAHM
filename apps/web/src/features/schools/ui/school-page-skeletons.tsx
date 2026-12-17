import { SkeletonBlock, SkeletonLine } from "@/components/ui/skeleton-primitives";
import {
  DashboardAttendanceTodaySkeleton,
  DashboardChartsSkeleton,
  DashboardInsightsSkeleton,
  DashboardMetricsSkeleton,
  DashboardWelcomeSkeleton,
} from "@/features/schools/dashboard/dashboard-skeletons";
import { AttendanceHeaderSkeleton, AttendanceSummarySkeleton, AttendanceWorkspaceSkeleton } from "@/features/schools/attendance/attendance-skeletons";

export const SCHOOL_MAIN_CLASS = "w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5";

function SkeletonBreadcrumbs() {
  return (
    <nav aria-hidden className="flex flex-wrap items-center gap-2 text-sm">
      <SkeletonLine className="h-3 w-16" />
      <span className="text-line">/</span>
      <SkeletonLine className="h-3 w-24" />
    </nav>
  );
}

export function SchoolPageHeaderSkeleton({ withEyebrow = false }: { withEyebrow?: boolean }) {
  return (
    <div className="mt-3 space-y-2" aria-hidden>
      {withEyebrow ? <SkeletonLine className="h-3 w-20" /> : null}
      <SkeletonLine className="h-8 w-56 max-w-full" />
      <SkeletonLine className="h-4 w-full max-w-xl" />
    </div>
  );
}

export function SchoolSubTabsSkeleton({ tabs = 3 }: { tabs?: number }) {
  return (
    <div className="mt-6 flex flex-wrap gap-2" aria-busy="true" aria-label="Loading sections">
      {Array.from({ length: tabs }, (_, i) => (
        <SkeletonBlock key={i} className="h-10 w-28 rounded-full" />
      ))}
    </div>
  );
}

export function SchoolBannerSkeleton() {
  return <SkeletonBlock className="mt-6 h-20 rounded-2xl" aria-hidden />;
}

export function SchoolDataTableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-paper-elevated" aria-busy="true" aria-label="Loading table">
      <div className="flex gap-4 border-b border-line bg-paper px-4 py-3">
        <SkeletonLine className="h-3 w-24" />
        <SkeletonLine className="h-3 w-20" />
        <SkeletonLine className="h-3 w-28" />
        <SkeletonLine className="h-3 w-16" />
      </div>
      <div className="divide-y divide-line/70">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-3">
            <SkeletonLine className="h-4 w-32" />
            <SkeletonLine className="h-4 w-24" />
            <SkeletonLine className="h-4 w-20" />
            <SkeletonBlock className="ml-auto h-6 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SchoolCardGridSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true" aria-label="Loading summary cards">
      {Array.from({ length: cards }, (_, i) => (
        <SkeletonBlock key={i} className="h-28 rounded-2xl" />
      ))}
    </div>
  );
}

export function SchoolMembersExtrasSkeleton() {
  return (
    <div className="mt-12 space-y-10" aria-busy="true" aria-label="Loading staff operations">
      <div>
        <SkeletonLine className="h-7 w-64" />
        <SkeletonLine className="mt-2 h-4 w-full max-w-2xl" />
        <SchoolDataTableSkeleton rows={4} />
      </div>
      <div>
        <SkeletonLine className="h-7 w-48" />
        <SkeletonLine className="mt-2 h-4 w-full max-w-2xl" />
        <SchoolDataTableSkeleton rows={5} />
      </div>
    </div>
  );
}

export function SchoolPanelSkeleton() {
  return (
    <div className="mt-8 space-y-4" aria-busy="true" aria-label="Loading panel">
      <SkeletonBlock className="h-12 rounded-xl" />
      <SchoolDataTableSkeleton rows={6} />
    </div>
  );
}

export function SchoolProfileSkeleton() {
  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]" aria-busy="true" aria-label="Loading profile">
      <div className="space-y-4">
        <SkeletonBlock className="h-40 rounded-2xl" />
        <SkeletonBlock className="h-56 rounded-2xl" />
      </div>
      <SkeletonBlock className="h-64 rounded-2xl" />
    </div>
  );
}

export function SchoolStudentsWorkspaceSkeleton() {
  return (
    <>
      <SchoolBannerSkeleton />
      <SchoolSubTabsSkeleton tabs={3} />
      <SchoolDataTableSkeleton rows={8} />
    </>
  );
}

type RouteLoadingVariant =
  "dashboard" | "attendance" | "list" | "list-breadcrumbs" | "tabs" | "academic" | "members" | "fees" | "activity" | "profile";

export function SchoolConsoleRouteLoading({ variant }: { variant: RouteLoadingVariant }) {
  return (
    <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS} aria-busy="true" aria-live="polite">
      {variant === "dashboard" ? (
        <>
          <DashboardWelcomeSkeleton />
          <div className="mt-6">
            <DashboardMetricsSkeleton showFinance showNotify />
          </div>
          <DashboardAttendanceTodaySkeleton />
          <DashboardChartsSkeleton />
          <DashboardInsightsSkeleton />
          <SkeletonBlock className="mt-6 h-40 rounded-2xl" />
        </>
      ) : null}

      {variant === "attendance" ? (
        <>
          <AttendanceHeaderSkeleton />
          <AttendanceSummarySkeleton />
          <AttendanceWorkspaceSkeleton />
        </>
      ) : null}

      {variant === "list-breadcrumbs" ? (
        <>
          <SkeletonBreadcrumbs />
          <SchoolPageHeaderSkeleton />
          <SchoolDataTableSkeleton />
        </>
      ) : null}

      {variant === "list" ? (
        <>
          <SchoolPageHeaderSkeleton withEyebrow />
          <SchoolDataTableSkeleton />
        </>
      ) : null}

      {variant === "tabs" ? (
        <>
          <SkeletonBreadcrumbs />
          <SchoolPageHeaderSkeleton />
          <SchoolStudentsWorkspaceSkeleton />
        </>
      ) : null}

      {variant === "academic" ? (
        <>
          <SkeletonBreadcrumbs />
          <SchoolPageHeaderSkeleton />
          <SchoolBannerSkeleton />
          <SchoolSubTabsSkeleton tabs={5} />
          <SchoolPanelSkeleton />
        </>
      ) : null}

      {variant === "members" ? (
        <>
          <SchoolPageHeaderSkeleton withEyebrow />
          <SchoolDataTableSkeleton />
          <SchoolMembersExtrasSkeleton />
        </>
      ) : null}

      {variant === "fees" ? (
        <>
          <SkeletonLine className="h-4 w-32" />
          <SchoolPageHeaderSkeleton withEyebrow />
          <SchoolCardGridSkeleton cards={4} />
          <SchoolDataTableSkeleton rows={6} />
        </>
      ) : null}

      {variant === "activity" ? (
        <>
          <SchoolPageHeaderSkeleton withEyebrow />
          <SchoolDataTableSkeleton rows={10} />
        </>
      ) : null}

      {variant === "profile" ? (
        <>
          <SkeletonBreadcrumbs />
          <SchoolPageHeaderSkeleton />
          <SchoolProfileSkeleton />
        </>
      ) : null}
    </main>
  );
}
