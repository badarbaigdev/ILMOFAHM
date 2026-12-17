export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-line/50 ${className}`} aria-hidden />;
}

export function SkeletonLine({ className = "h-4 w-32" }: { className?: string }) {
  return <SkeletonBlock className={className} />;
}
