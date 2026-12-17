"use client";

import { useEffect, useState } from "react";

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
      second: "2-digit",
      hour12: true,
    }).format(now),
  };
}

/** Isolated 1s ticker so the rest of the welcome header does not re-render. */
export function DashboardLiveClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  const clock = formatLiveClock(now);

  return (
    <time dateTime={now.toISOString()} className="block text-sm font-medium text-muted tabular-nums">
      {clock.date}
      <span className="mx-2 text-line">·</span>
      {clock.time}
    </time>
  );
}
