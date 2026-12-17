import type { SchoolRole } from "@/features/schools/authorization";

export type DashboardStreamContext = {
  schoolId: string;
  userId: string;
  role: SchoolRole;
  schoolName: string;
  schoolStatus: string;
  institutionType: string;
  today: string;
  todayLabel: string;
  canNotifyTeachers: boolean;
  showFinance: boolean;
  canManage: boolean;
  loadStudents: boolean;
  loadFees: boolean;
  loadAttendance: boolean;
  loadTeachers: boolean;
  loadAbsentPanel: boolean;
  loadSetupGuide: boolean;
  loadAcademicBanner: boolean;
};
