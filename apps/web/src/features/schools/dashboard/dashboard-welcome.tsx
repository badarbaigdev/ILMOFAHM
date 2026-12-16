"use client";

import { useEffect, useState } from "react";

import { SchoolPlanVariantBadge, type SchoolPlanVariant } from "@/features/billing/plan-variant-mark";
import { StatusBadge } from "@/features/schools/ui/data-table";

function formatLiveClock(now: Date): { date: string; time: string } {
  return {
    date: new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(now),
    time: new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(now),
  };
}

function greetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function friendlyFirstName(displayName: string): string {
  const raw = displayName.trim().split(/\s+/)[0] || displayName;
  const local = raw.includes("@") ? raw.split("@")[0]! : raw;
  const segment = local.split(/[._-]/)[0] || local;
  if (!segment) return displayName;
  return segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase();
}

export function DashboardWelcomeBanner({
  displayName,
  roleLabel,
  schoolName,
  schoolStatus,
  ownerPlanVariant = null,
}: {
  displayName: string;
  roleLabel: string;
  schoolName?: string;
  schoolStatus?: string;
  ownerPlanVariant?: SchoolPlanVariant | null;
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const greeting = greetingForHour(now.getHours());
  const firstName = friendlyFirstName(displayName);
  const clock = formatLiveClock(now);
  const showStatus = Boolean(schoolStatus || ownerPlanVariant);

  return (
    <header aria-label="Welcome" className="mb-4 border-b border-line pb-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs text-muted tabular-nums">
            {clock.date}
            <span className="mx-1.5 text-line">·</span>
            {clock.time}
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            {greeting}, {firstName}
          </h1>
          {schoolName ? (
            <p className="mt-1 text-sm text-muted">
              <span className="font-medium text-ink">{schoolName}</span>
              {roleLabel ? (
                <>
                  <span className="mx-1.5 text-line">·</span>
                  <span className="capitalize">{roleLabel}</span>
                </>
              ) : null}
            </p>
          ) : roleLabel ? (
            <p className="mt-1 text-sm capitalize text-muted">{roleLabel}</p>
          ) : null}
        </div>
        {showStatus ? (
          <div className="flex flex-wrap items-center justify-start gap-2 sm:justify-end">
            {schoolStatus ? <StatusBadge status={schoolStatus} /> : null}
            {ownerPlanVariant ? <SchoolPlanVariantBadge plan={ownerPlanVariant} /> : null}
          </div>
        ) : null}
      </div>
    </header>
  );
}
