import { SkeletonBlock, SkeletonLine } from "@/components/ui/skeleton-primitives";

export function AttendanceSummarySkeleton() {
  return (
    <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5" aria-busy="true" aria-label="Loading attendance summary">
      {Array.from({ length: 5 }, (_, i) => (
        <SkeletonBlock key={i} className="h-24 rounded-2xl" />
      ))}
    </section>
  );
}

export function AttendanceWorkspaceSkeleton() {
  return (
    <div className="mt-6 space-y-4" aria-busy="true" aria-label="Loading classes and register">
      <SkeletonLine className="h-4 w-32" />
      <SkeletonBlock className="h-64 rounded-2xl" />
    </div>
  );
}

export function AttendanceHeaderSkeleton() {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3" aria-busy="true" aria-label="Loading attendance header">
      <div className="space-y-2">
        <SkeletonLine className="h-3 w-40" />
        <SkeletonLine className="h-8 w-48" />
        <SkeletonLine className="h-4 w-56" />
      </div>
      <SkeletonBlock className="h-10 w-40 rounded-md" />
    </header>
  );
}
