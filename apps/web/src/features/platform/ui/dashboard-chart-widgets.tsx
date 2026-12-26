"use client";

import { useId, useState } from "react";

export type ChartSlice = {
  id: string;
  label: string;
  value: number;
  color: string;
};

type TooltipState = {
  title: string;
  detail: string;
};

function ChartTooltip({ tooltip }: { tooltip: TooltipState | null }) {
  if (!tooltip) return null;
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-line bg-ink px-2.5 py-1.5 text-xs text-white shadow-lg"
    >
      <p className="font-medium">{tooltip.title}</p>
      <p className="text-white/80">{tooltip.detail}</p>
    </div>
  );
}

function sliceTooltip(slice: ChartSlice, total: number): TooltipState {
  const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0;
  return {
    title: slice.label,
    detail: `${slice.value} · ${pct}% of total`,
  };
}

export function HorizontalBarChart({ title, slices, emptyLabel = "No data yet" }: { title: string; slices: ChartSlice[]; emptyLabel?: string }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const total = slices.reduce((sum, s) => sum + s.value, 0);

  return (
    <section className="rounded-2xl border border-line bg-paper-elevated p-5">
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      {total === 0 ? (
        <p className="mt-8 text-sm text-muted">{emptyLabel}</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {slices.map((slice) => {
            const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0;
            const active = activeId === slice.id;
            return (
              <li
                key={slice.id}
                className={`relative rounded-lg px-1 py-1 transition-colors ${active ? "bg-teal/5" : "hover:bg-paper"}`}
                onMouseEnter={() => {
                  setActiveId(slice.id);
                  setTooltip(sliceTooltip(slice, total));
                }}
                onMouseLeave={() => {
                  setActiveId(null);
                  setTooltip(null);
                }}
              >
                <ChartTooltip tooltip={active ? tooltip : null} />
                <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                  <span className={active ? "font-medium text-ink" : "text-ink"}>{slice.label}</span>
                  <span className="tabular-nums text-muted">
                    {slice.value}
                    <span className="ml-1 text-xs">({pct}%)</span>
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-paper">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${active ? "opacity-100 ring-2 ring-teal/30" : "opacity-90"}`}
                    style={{
                      width: `${pct}%`,
                      backgroundColor: slice.color,
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function DonutChart({
  title,
  slices,
  centerLabel,
  emptyLabel = "No data yet",
}: {
  title: string;
  slices: ChartSlice[];
  centerLabel?: string;
  emptyLabel?: string;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const titleId = useId();
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const size = 160;
  const stroke = 22;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const arcs =
    total === 0
      ? []
      : slices
          .filter((s) => s.value > 0)
          .map((slice) => {
            const length = (slice.value / total) * circumference;
            const arc = {
              ...slice,
              dasharray: `${length} ${circumference - length}`,
              dashoffset: -offset,
            };
            offset += length;
            return arc;
          });

  function activate(slice: ChartSlice) {
    setActiveId(slice.id);
    setTooltip(sliceTooltip(slice, total));
  }

  return (
    <section className="rounded-2xl border border-line bg-paper-elevated p-5" aria-labelledby={titleId}>
      <h2 id={titleId} className="text-sm font-semibold text-ink">
        {title}
      </h2>
      {total === 0 ? (
        <p className="mt-8 text-sm text-muted">{emptyLabel}</p>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-6">
          <div className="relative mx-auto shrink-0">
            <ChartTooltip tooltip={tooltip} />
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={title} className="overflow-visible">
              <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e8eef5" strokeWidth={stroke} />
              {arcs.map((arc) => {
                const active = activeId === arc.id;
                const dimmed = activeId != null && !active;
                return (
                  <circle
                    key={arc.id}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={arc.color}
                    strokeWidth={active ? stroke + 4 : stroke}
                    strokeDasharray={arc.dasharray}
                    strokeDashoffset={arc.dashoffset}
                    strokeLinecap="butt"
                    transform={`rotate(-90 ${size / 2} ${size / 2})`}
                    className="cursor-pointer transition-[stroke-width,opacity] duration-150"
                    style={{ opacity: dimmed ? 0.35 : 1 }}
                    onMouseEnter={() => activate(arc)}
                    onMouseLeave={() => {
                      setActiveId(null);
                      setTooltip(null);
                    }}
                  >
                    <title>{`${arc.label}: ${arc.value}`}</title>
                  </circle>
                );
              })}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              {activeId && tooltip ? (
                <>
                  <p className="text-lg font-semibold tabular-nums text-ink">{tooltip.title}</p>
                  <p className="text-[0.65rem] text-muted">{tooltip.detail}</p>
                </>
              ) : (
                <>
                  <p className="text-2xl font-semibold tabular-nums text-ink">{total}</p>
                  <p className="text-[0.65rem] tracking-wide text-muted uppercase">{centerLabel ?? "Total"}</p>
                </>
              )}
            </div>
          </div>
          <ul className="min-w-[10rem] flex-1 space-y-2 text-sm">
            {slices.map((slice) => {
              const active = activeId === slice.id;
              return (
                <li
                  key={slice.id}
                  className={`flex cursor-pointer items-center gap-2 rounded-md px-1 py-0.5 transition-colors ${active ? "bg-teal/10" : "hover:bg-paper"}`}
                  onMouseEnter={() => activate(slice)}
                  onMouseLeave={() => {
                    setActiveId(null);
                    setTooltip(null);
                  }}
                >
                  <span
                    aria-hidden
                    className={`h-2.5 w-2.5 shrink-0 rounded-full transition-transform ${active ? "scale-125" : ""}`}
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className={`min-w-0 flex-1 truncate ${active ? "font-medium text-ink" : "text-ink"}`}>{slice.label}</span>
                  <span className="tabular-nums text-muted">{slice.value}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

export type ClassAttendanceBarRow = {
  sectionId: string;
  classLabel: string;
  present: number;
  absent: number;
  late: number;
  total: number;
};

const CLASS_PRESENT_COLOR = "#059669";
const CLASS_LATE_COLOR = "#0ea5e9";
const CLASS_ABSENT_COLOR = "#ef4444";

export function ClassAttendanceStackedBarChart({
  title,
  rows,
  emptyLabel = "No submitted attendance for today yet.",
}: {
  title: string;
  rows: ClassAttendanceBarRow[];
  emptyLabel?: string;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const maxTotal = rows.reduce((m, r) => Math.max(m, r.total), 0);

  return (
    <div className="relative mt-4 rounded-xl border border-line bg-paper p-4">
      <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{emptyLabel}</p>
      ) : (
        <>
          <div className="absolute right-4 top-4">
            <ChartTooltip tooltip={activeId ? tooltip : null} />
          </div>
          <ul className="mt-3 space-y-3">
            {rows.map((row) => {
              const scale = maxTotal > 0 ? 100 / maxTotal : 0;
              const active = activeId === row.sectionId;
              const showTip = (part: string, count: number) => {
                setActiveId(row.sectionId);
                setTooltip({
                  title: row.classLabel,
                  detail: `${part}: ${count} · ${row.total} marked`,
                });
              };
              return (
                <li
                  key={row.sectionId}
                  className={`rounded-lg px-1 py-1 transition-colors ${active ? "bg-teal/5" : ""}`}
                  onMouseLeave={() => {
                    setActiveId(null);
                    setTooltip(null);
                  }}
                >
                  <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                    <span className={active ? "font-medium text-ink" : "text-ink"}>{row.classLabel}</span>
                    <span className="text-xs tabular-nums text-muted">{row.total} students</span>
                  </div>
                  <div
                    className={`flex h-3 overflow-hidden rounded-full bg-paper ring-1 ring-line/80 transition-shadow ${active ? "ring-teal/40" : ""}`}
                  >
                    {row.present > 0 ? (
                      <div
                        className="h-full cursor-pointer transition-opacity hover:opacity-100"
                        style={{
                          width: `${row.present * scale}%`,
                          backgroundColor: CLASS_PRESENT_COLOR,
                          opacity: activeId && activeId !== row.sectionId ? 0.4 : 0.92,
                        }}
                        onMouseEnter={() => showTip("Present", row.present)}
                      />
                    ) : null}
                    {row.late > 0 ? (
                      <div
                        className="h-full cursor-pointer transition-opacity hover:opacity-100"
                        style={{
                          width: `${row.late * scale}%`,
                          backgroundColor: CLASS_LATE_COLOR,
                          opacity: activeId && activeId !== row.sectionId ? 0.4 : 0.92,
                        }}
                        onMouseEnter={() => showTip("Late", row.late)}
                      />
                    ) : null}
                    {row.absent > 0 ? (
                      <div
                        className="h-full cursor-pointer transition-opacity hover:opacity-100"
                        style={{
                          width: `${row.absent * scale}%`,
                          backgroundColor: CLASS_ABSENT_COLOR,
                          opacity: activeId && activeId !== row.sectionId ? 0.4 : 0.92,
                        }}
                        onMouseEnter={() => showTip("Absent", row.absent)}
                      />
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex flex-wrap gap-3 text-[0.65rem] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: CLASS_PRESENT_COLOR }} aria-hidden />
              Present
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: CLASS_LATE_COLOR }} aria-hidden />
              Late
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: CLASS_ABSENT_COLOR }} aria-hidden />
              Absent
            </span>
          </div>
        </>
      )}
    </div>
  );
}
