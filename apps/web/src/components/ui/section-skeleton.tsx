type SectionSkeletonProps = {
  rows?: number;
  className?: string;
};

export function SectionSkeleton({
  rows = 4,
  className = "",
}: SectionSkeletonProps) {
  return (
    <div
      className={`animate-pulse space-y-3 ${className}`}
      aria-busy="true"
      aria-live="polite"
      aria-label="Loading content"
    >
      <div className="h-4 w-40 rounded bg-line/80" />
      <div className="h-24 rounded-lg bg-line/50" />
      {Array.from({ length: Math.max(0, rows - 2) }, (_, i) => (
        <div key={i} className="h-16 rounded-lg bg-line/40" />
      ))}
    </div>
  );
}
