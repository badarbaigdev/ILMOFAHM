import { SchoolAttendancePanel } from "@/features/schools/attendance/attendance-panel";
import { loadAttendanceWorkspace } from "@/features/schools/attendance/attendance-loaders";
import { schoolBrandLogoUrl, schoolBrandName } from "@/features/schools/branding";
import type { SchoolRole } from "@/features/schools/authorization";
import type { SchoolRecord } from "@/features/schools/context";
import { DashboardSectionError } from "@/features/schools/dashboard/dashboard-section-error";

export async function AttendanceWorkspaceSection({
  school,
  userId,
  role,
  selectedDate,
  selectedSectionId,
  canManage,
  canCorrect,
  canNotifyTeachers,
}: {
  school: SchoolRecord;
  userId: string;
  role: SchoolRole;
  selectedDate: string;
  selectedSectionId: string;
  canManage: boolean;
  canCorrect: boolean;
  canNotifyTeachers: boolean;
}) {
  try {
    const data = await loadAttendanceWorkspace({
      schoolId: school.id,
      userId,
      role,
      selectedDate,
      selectedSectionId,
    });

    return (
      <SchoolAttendancePanel
        schoolId={school.id}
        schoolName={schoolBrandName(school)}
        schoolLogoUrl={schoolBrandLogoUrl(school)}
        sections={data.sections}
        grades={data.grades}
        students={data.students}
        classRows={data.classRows}
        sessions={data.sessions}
        activeSession={data.activeSession}
        marks={data.marks}
        selectedSectionId={selectedSectionId}
        selectedDate={selectedDate}
        daySummary={data.daySummary}
        canManage={canManage}
        canCorrect={canCorrect}
        canNotifyTeachers={canNotifyTeachers}
        attendanceReminders={data.attendanceReminders}
        hideDaySummary
        hidePageHeader
      />
    );
  } catch {
    return <DashboardSectionError title="Classes and register could not load" message="Try changing the date or refreshing the page." />;
  }
}
