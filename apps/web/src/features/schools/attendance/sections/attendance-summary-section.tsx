import { AttendanceDaySummaryCards } from "@/features/schools/attendance/attendance-summary-cards";
import { loadAttendanceDaySummary } from "@/features/schools/attendance/attendance-loaders";
import { DashboardSectionError } from "@/features/schools/dashboard/dashboard-section-error";

export async function AttendanceSummarySection({ schoolId, selectedDate }: { schoolId: string; selectedDate: string }) {
  try {
    const daySummary = await loadAttendanceDaySummary(schoolId, selectedDate);
    return <AttendanceDaySummaryCards daySummary={daySummary} />;
  } catch {
    return <DashboardSectionError title="Attendance summary could not load" message="Other parts of the page are still available." />;
  }
}
