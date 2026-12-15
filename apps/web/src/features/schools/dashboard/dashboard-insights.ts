import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  listSchoolGrades,
  listSchoolSections,
} from "@/features/schools/academic/queries";
import {
  buildAbsentStudentParentContacts,
  mergeUpcomingEvents,
  pickUpcomingExams,
  pickUpcomingHolidays,
  type AbsentStudentParentContactRow,
  type DashboardEventRow,
  type DashboardNoticeRow,
  type FacultyOnLeaveRow,
} from "@/features/schools/dashboard/dashboard-insights.shared";
import {
  listSchoolAttendanceMarksForDate,
  listSchoolAttendanceSessionsForDate,
} from "@/features/schools/attendance/queries";
import {
  listSchoolGuardians,
  listSchoolStudentGuardians,
} from "@/features/schools/guardians/queries";
import { listSchoolStudents } from "@/features/schools/students/queries";
import { listSchoolHolidays } from "@/features/schools/context";
import { listSchoolExaminations } from "@/features/schools/exams/queries";
import { listSchoolActivityLogs } from "@/features/schools/logs/queries";

export type {
  AbsentStudentParentContactRow,
  DashboardEventRow,
  DashboardNoticeRow,
  FacultyOnLeaveRow,
} from "@/features/schools/dashboard/dashboard-insights.shared";

export {
  formatDashboardDateLabel,
  mergeUpcomingEvents,
  pickUpcomingExams,
  pickUpcomingHolidays,
} from "@/features/schools/dashboard/dashboard-insights.shared";

export async function loadFacultyOnLeave(
  supabase: SupabaseClient,
  schoolId: string,
): Promise<FacultyOnLeaveRow[]> {
  const todayIso = new Date().toISOString().slice(0, 10);
  const { listApprovedStaffLeaveOverlapping } =
    await import("@/features/schools/leave/queries");
  try {
    const rows = await listApprovedStaffLeaveOverlapping(
      supabase,
      schoolId,
      todayIso,
    );
    return rows.map((row) => ({
      id: row.id,
      name: row.applicantName,
      leaveFrom: row.startDate,
      leaveTo: row.endDate,
      reason: row.reason,
    }));
  } catch {
    return [];
  }
}

export async function loadDashboardUpcomingEvents(
  supabase: SupabaseClient,
  schoolId: string,
  todayIso: string,
): Promise<DashboardEventRow[]> {
  const [holidays, exams] = await Promise.all([
    listSchoolHolidays(supabase, schoolId).catch(() => []),
    listSchoolExaminations(supabase, schoolId).catch(() => []),
  ]);
  return mergeUpcomingEvents(
    pickUpcomingExams(exams, todayIso),
    pickUpcomingHolidays(holidays, todayIso),
  );
}

export async function loadAbsentStudentsParentContacts(
  supabase: SupabaseClient,
  schoolId: string,
  dateIso: string,
): Promise<AbsentStudentParentContactRow[]> {
  try {
    const [marks, sessions, students, guardians, links, grades, sections] =
      await Promise.all([
        listSchoolAttendanceMarksForDate(supabase, schoolId, dateIso),
        listSchoolAttendanceSessionsForDate(supabase, schoolId, dateIso),
        listSchoolStudents(supabase, schoolId),
        listSchoolGuardians(supabase, schoolId),
        listSchoolStudentGuardians(supabase, schoolId),
        listSchoolGrades(supabase, schoolId),
        listSchoolSections(supabase, schoolId),
      ]);

    const sessionStatusById = new Map(sessions.map((s) => [s.id, s.status]));

    return buildAbsentStudentParentContacts({
      marks,
      sessions,
      students,
      sections,
      grades,
      links,
      guardians,
      requireSubmittedSessions: true,
      sessionStatusById,
    });
  } catch {
    return [];
  }
}

export async function loadDashboardNotices(
  supabase: SupabaseClient,
  schoolId: string,
): Promise<DashboardNoticeRow[]> {
  const logs = await listSchoolActivityLogs(supabase, schoolId, {
    limit: 5,
  }).catch(() => []);
  return logs.map((row) => ({
    id: row.id,
    title:
      row.eventType === "attendance_reminder"
        ? "Attendance reminder"
        : "School update",
    body: row.summary,
    postedAt: row.createdAt,
  }));
}
