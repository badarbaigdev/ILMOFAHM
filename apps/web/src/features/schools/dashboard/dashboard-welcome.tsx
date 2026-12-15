"use client";

import { useEffect, useState } from "react";

import {
  SchoolPlanVariantBadge,
  SchoolPlanVariantIconMark,
  type SchoolPlanVariant,
} from "@/features/billing/plan-variant-mark";

function formatLiveClock(now: Date): string {
  const date = now.toLocaleString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const time = now.toLocaleString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
  return `${date} at ${time}`;
}

function greetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function DashboardWelcomeBanner({
  displayName,
  roleLabel,
  schoolName,
  ownerPlanVariant = null,
}: {
  displayName: string;
  roleLabel: string;
  schoolName?: string;
  /** Shown for school owners: icon before name + plan badge after name. */
  ownerPlanVariant?: SchoolPlanVariant | null;
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const greeting = greetingForHour(now.getHours());
  const firstName = displayName.trim().split(/\s+/)[0] || displayName;

  return (
    <section
      aria-label="Welcome"
      className="mb-6 rounded-2xl border border-line bg-gradient-to-br from-paper-elevated via-paper-elevated to-teal/5 px-4 py-4 shadow-sm sm:px-5 sm:py-5"
    >
      <div className="flex min-h-[5.5rem] flex-col justify-center gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-[0.65rem] font-semibold tracking-[0.18em] text-teal uppercase">
            {greeting}
          </p>
          <h1 className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-2xl font-semibold tracking-tight text-ink">
            {ownerPlanVariant ? (
              <SchoolPlanVariantIconMark plan={ownerPlanVariant} />
            ) : null}
            <span>Welcome, {firstName}</span>
            {ownerPlanVariant ? (
              <SchoolPlanVariantBadge plan={ownerPlanVariant} />
            ) : null}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {schoolName ? (
              <>
                {schoolName}
                <span className="mx-2 text-line">·</span>
              </>
            ) : null}
            <span className="capitalize">{roleLabel}</span>
          </p>
        </div>
        <time
          dateTime={now.toISOString()}
          className="shrink-0 text-center text-sm leading-relaxed font-medium text-muted tabular-nums sm:max-w-[min(100%,22rem)] sm:text-right sm:text-base"
        >
          {formatLiveClock(now)}
        </time>
      </div>
    </section>
  );
}
