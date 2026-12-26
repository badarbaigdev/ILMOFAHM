import {
  ClassAttendanceStackedBarChart,
  DonutChart,
  HorizontalBarChart,
  type ChartSlice,
  type ClassAttendanceBarRow,
} from "@/features/platform/ui/dashboard-chart-widgets";

export { ClassAttendanceStackedBarChart, DonutChart, HorizontalBarChart, type ChartSlice, type ClassAttendanceBarRow };

const DEFAULT_COLORS = ["#0f766e", "#0ea5e9", "#f59e0b", "#ef4444", "#8b5cf6", "#64748b", "#14b8a6", "#f97316"];

export function StatCard({
  label,
  value,
  hint,
  href,
  tone = "default",
}: {
  label: string;
  value: number | string;
  hint?: string;
  href?: string;
  tone?: "default" | "warn" | "ok" | "info";
}) {
  const toneClass =
    tone === "warn"
      ? "border-amber-200 bg-amber-50/80"
      : tone === "ok"
        ? "border-emerald-200 bg-emerald-50/70"
        : tone === "info"
          ? "border-sky-200 bg-sky-50/70"
          : "border-line bg-paper-elevated";

  const inner = (
    <>
      <p className="text-xs font-medium tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-ink">{value}</p>
      {hint ? <p className="mt-2 text-xs text-muted">{hint}</p> : null}
    </>
  );

  if (href) {
    return (
      <a href={href} className={`card-interactive block rounded-2xl border p-4 no-underline ${toneClass}`}>
        {inner}
      </a>
    );
  }

  return <article className={`rounded-2xl border p-4 ${toneClass}`}>{inner}</article>;
}

export function colorForIndex(index: number): string {
  return DEFAULT_COLORS[index % DEFAULT_COLORS.length]!;
}

export function buildSlices(entries: Array<{ id: string; label: string; value: number }>): ChartSlice[] {
  return entries.map((entry, index) => ({
    ...entry,
    color: colorForIndex(index),
  }));
}
