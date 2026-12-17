"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { StatCard } from "@/features/platform/ui/dashboard-charts";
import type { SchoolAttendanceDaySummary } from "@/features/schools/attendance/summary";
import { formatDashboardMoney } from "@/features/schools/dashboard/format-dashboard-money";

const NotifyTeachersDialog = dynamic(() => import("@/features/schools/dashboard/notify-teachers-dialog").then((m) => m.NotifyTeachersDialog), {
  ssr: false,
});

export function DashboardMetricsStrip({
  schoolId,
  today,
  canNotifyTeachers,
  showFinance,
  studentCount,
  enrolmentCount,
  attendanceDay,
  attendanceOpen,
  feeDue,
  feeCollected,
  feeOverdue,
  q,
}: {
  schoolId: string;
  today: string;
  canNotifyTeachers: boolean;
  showFinance: boolean;
  studentCount: number;
  enrolmentCount: number;
  attendanceDay: SchoolAttendanceDaySummary;
  attendanceOpen: number;
  feeDue: string;
  feeCollected: string;
  feeOverdue: string;
  q: string;
}) {
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [notifySession, setNotifySession] = useState(0);

  function closeNotifyDialog() {
    setNotifyOpen(false);
    setNotifySession((n) => n + 1);
  }

  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
          {canNotifyTeachers ? (
            <div className="flex shrink-0 items-stretch lg:w-60 xl:w-64">
              <button
                type="button"
                onClick={() => setNotifyOpen(true)}
                className="group flex w-full flex-col justify-between rounded-2xl border-2 border-dashed border-teal/35 bg-teal/[0.06] px-4 py-5 text-left transition hover:border-teal hover:bg-teal/10"
              >
                <div>
                  <span className="inline-flex items-center rounded-full bg-teal/15 px-2 py-0.5 text-[0.65rem] font-bold tracking-wide text-teal uppercase">
                    Tap to send
                  </span>
                  <span className="mt-3 block text-lg font-semibold leading-snug text-ink">Message your teachers</span>
                  <span className="mt-2 block text-sm leading-relaxed text-muted">
                    Meeting time, attendance reminder, or a short notice for your teaching staff.
                  </span>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal group-hover:underline">
                  Open notify
                  <span aria-hidden className="transition group-hover:translate-x-0.5">
                    →
                  </span>
                </span>
              </button>
            </div>
          ) : null}
          <section aria-label="Key metrics" className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Students" value={studentCount} hint={`${enrolmentCount} enrolled`} href={`/school/students?${q}`} tone="info" />
            <StatCard
              label="Present today"
              value={attendanceDay.byStatus.present + attendanceDay.byStatus.late + attendanceDay.byStatus.half_day}
              hint={attendanceDay.presentRate != null ? `${attendanceDay.presentRate}% of marked` : "No marks yet"}
              href={`/school/attendance?${q}&date=${today}`}
              tone="ok"
            />
            <StatCard
              label="Absent today"
              value={attendanceDay.byStatus.absent + attendanceDay.byStatus.excused}
              hint={`${attendanceDay.byStatus.absent} absent · ${attendanceDay.byStatus.excused} excused`}
              href={`/school/attendance?${q}&date=${today}`}
              tone={attendanceDay.byStatus.absent > 0 ? "warn" : "default"}
            />
            <StatCard
              label="Draft registers"
              value={attendanceOpen}
              hint="Sessions to submit"
              href={`/school/attendance?${q}`}
              tone={attendanceOpen > 0 ? "warn" : "default"}
            />
          </section>
        </div>

        {showFinance ? (
          <div>
            <h2 className="mb-3 text-xs font-semibold tracking-[0.16em] text-muted uppercase">Finance</h2>
            <section aria-label="Finance summary" className="grid gap-3 sm:grid-cols-3">
              <StatCard
                label="Collected"
                value={formatDashboardMoney(feeCollected)}
                hint="All recorded payments"
                href={`/school/fees?${q}`}
                tone="ok"
              />
              <StatCard label="Outstanding" value={formatDashboardMoney(feeDue)} hint="Open charges" href={`/school/fees?${q}`} tone="warn" />
              <StatCard
                label="Overdue"
                value={formatDashboardMoney(feeOverdue)}
                hint="Past due date"
                href={`/school/fees?${q}`}
                tone={Number(feeOverdue) > 0 ? "warn" : "default"}
              />
            </section>
          </div>
        ) : null}
      </div>
      {canNotifyTeachers && notifyOpen ? (
        <NotifyTeachersDialog key={notifySession} open onClose={closeNotifyDialog} schoolId={schoolId} today={today} />
      ) : null}
    </>
  );
}
