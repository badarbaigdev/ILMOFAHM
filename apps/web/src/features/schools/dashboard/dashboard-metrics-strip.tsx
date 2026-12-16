"use client";

import { useState } from "react";

import { StatCard } from "@/features/platform/ui/dashboard-charts";
import type { SchoolAttendanceDaySummary } from "@/features/schools/attendance/summary";
import { NotifyTeachersDialog } from "@/features/schools/dashboard/notify-teachers-dialog";

export function DashboardMetricsStrip({
  schoolId,
  today,
  canNotifyTeachers,
  studentCount,
  enrolmentCount,
  attendanceDay,
  attendanceOpen,
  q,
}: {
  schoolId: string;
  today: string;
  canNotifyTeachers: boolean;
  studentCount: number;
  enrolmentCount: number;
  attendanceDay: SchoolAttendanceDaySummary;
  attendanceOpen: number;
  q: string;
}) {
  const [notifyOpen, setNotifyOpen] = useState(false);

  return (
    <>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-stretch">
        {canNotifyTeachers ? (
          <div className="flex shrink-0 items-stretch lg:w-52">
            <button
              type="button"
              onClick={() => setNotifyOpen(true)}
              className="flex w-full flex-col justify-center rounded-2xl border border-line bg-paper-elevated px-4 py-4 text-left transition hover:border-teal/40 hover:bg-teal/5"
            >
              <span className="text-[0.65rem] font-semibold tracking-[0.16em] text-teal uppercase">Staff</span>
              <span className="mt-1 text-sm font-semibold text-ink">Notify teachers</span>
              <span className="mt-1 text-xs text-muted">Meeting, attendance, or general message</span>
            </button>
          </div>
        ) : null}
        <section aria-label="Key metrics" className={`grid min-w-0 flex-1 gap-3 sm:grid-cols-2 xl:grid-cols-4`}>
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
      {canNotifyTeachers ? <NotifyTeachersDialog open={notifyOpen} onClose={() => setNotifyOpen(false)} schoolId={schoolId} today={today} /> : null}
    </>
  );
}
