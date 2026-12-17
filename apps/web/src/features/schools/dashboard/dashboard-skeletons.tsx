import { SkeletonBlock, SkeletonLine } from "@/components/ui/skeleton-primitives";

export function DashboardWelcomeSkeleton() {
  return (
    <div className="mb-8 rounded-2xl border border-line bg-paper-elevated px-5 py-6 sm:px-7 sm:py-8" aria-busy="true" aria-label="Loading welcome">
      <SkeletonLine className="h-4 w-56" />
      <SkeletonLine className="mt-4 h-9 w-72 max-w-full sm:h-10" />
      <SkeletonLine className="mt-3 h-5 w-48" />
    </div>
  );
}

export function DashboardMetricsSkeleton({ showFinance = false, showNotify = false }: { showFinance?: boolean; showNotify?: boolean }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading metrics">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
        {showNotify ? <SkeletonBlock className="h-44 w-full rounded-2xl lg:w-60 xl:w-64" /> : null}
        <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <SkeletonBlock key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      </div>
      {showFinance ? (
        <div>
          <SkeletonLine className="mb-3 h-3 w-16" />
          <div className="grid gap-3 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <SkeletonBlock key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function DashboardAttendanceTodaySkeleton() {
  return (
    <div className="mt-4 rounded-2xl border border-line bg-paper-elevated p-5" aria-busy="true" aria-label="Loading attendance summary">
      <SkeletonLine className="h-4 w-40" />
      <SkeletonLine className="mt-2 h-4 w-full max-w-md" />
      <div className="mt-4 grid gap-2 sm:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <SkeletonBlock key={i} className="h-20 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export function DashboardChartsSkeleton() {
  return (
    <section className="mt-4 grid gap-4 lg:grid-cols-3" aria-busy="true" aria-label="Loading charts">
      {Array.from({ length: 3 }, (_, i) => (
        <SkeletonBlock key={i} className="h-56 rounded-2xl" />
      ))}
    </section>
  );
}

export function DashboardInsightsSkeleton() {
  return (
    <section className="mt-6 grid gap-4 xl:grid-cols-3" aria-busy="true" aria-label="Loading school updates">
      {Array.from({ length: 3 }, (_, i) => (
        <SkeletonBlock key={i} className="h-48 rounded-2xl" />
      ))}
    </section>
  );
}

export function DashboardAbsentContactsSkeleton() {
  return <SkeletonBlock className="mt-6 h-40 rounded-2xl" aria-busy="true" aria-label="Loading absent contacts" />;
}

export function DashboardTeacherClassesSkeleton() {
  return <SkeletonBlock className="mt-4 h-28 rounded-2xl" aria-busy="true" aria-label="Loading your classes" />;
}
