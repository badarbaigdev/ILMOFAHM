import { primaryStatusEntries, type SchoolAttendanceDaySummary } from "@/features/schools/attendance/summary";
import { ATTENDANCE_STATUS_LABELS, type AttendanceStatus } from "@/features/schools/attendance/validate";

function statusTone(status: AttendanceStatus): string {
  switch (status) {
    case "present":
      return "border-emerald-300 bg-emerald-50 text-emerald-800";
    case "absent":
      return "border-red-300 bg-red-50 text-red-800";
    case "late":
      return "border-amber-300 bg-amber-50 text-amber-900";
    case "excused":
      return "border-sky-300 bg-sky-50 text-sky-900";
    case "half_day":
      return "border-violet-300 bg-violet-50 text-violet-900";
    default:
      return "border-line bg-paper text-ink";
  }
}

export function AttendanceDaySummaryCards({ daySummary }: { daySummary: SchoolAttendanceDaySummary }) {
  const summaryCards = primaryStatusEntries(daySummary.byStatus);
  return (
    <>
      <section aria-label="Attendance summary" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {summaryCards.map(({ status, value }) => (
          <article key={status} className={`rounded-2xl border p-4 ${statusTone(status)}`}>
            <p className="text-xs font-medium tracking-wide uppercase opacity-80">{ATTENDANCE_STATUS_LABELS[status]}</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
          </article>
        ))}
      </section>
      <p className="mt-2 text-xs text-muted">
        {daySummary.markedStudents > 0
          ? `${daySummary.markedStudents} marked · ${daySummary.draftSessions} draft · ${daySummary.submittedSessions} submitted${
              daySummary.presentRate != null ? ` · ${daySummary.presentRate}% in school` : ""
            }`
          : "Choose a class below to mark attendance."}
      </p>
    </>
  );
}
