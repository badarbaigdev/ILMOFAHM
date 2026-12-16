"use client";

import { SectionErrorBoundary } from "@/components/ui/section-error-boundary";

/** Wraps server-rendered dashboard content; isolates client subtree failures. */
export function SchoolDashboardShell({ children }: { children: React.ReactNode }) {
  return <SectionErrorBoundary sectionTitle="Dashboard">{children}</SectionErrorBoundary>;
}
