import "server-only";

import { cache } from "react";

import {
  getSchoolAttendanceSession,
  listSchoolAttendanceMarks,
  listSchoolAttendanceMarksForDate,
  listSchoolAttendanceSessions,
  listSchoolAttendanceSessionsForDate,
} from "@/features/schools/attendance/queries";
import { buildAttendanceClassRows } from "@/features/schools/attendance/class-rows";
import { summarizeSchoolAttendanceDay } from "@/features/schools/attendance/summary";
import { listSchoolGrades, listSchoolSections } from "@/features/schools/academic/queries";
import { authorizeSchoolSection } from "@/features/schools/authorization";
import { listSchoolAttendanceRemindersForTeacher } from "@/features/schools/logs/queries";
import { listTeacherSectionAssignments } from "@/features/schools/teacher-assignments/queries";
import { listSchoolEnrolments, listSchoolStudents } from "@/features/schools/students/queries";
import { getRequestSupabase } from "@/lib/supabase/request-session";
import type { SchoolRole } from "@/features/schools/authorization";

export const loadAttendanceDaySummary = cache(async (schoolId: string, date: string) => {
  const supabase = await getRequestSupabase();
  const [daySessions, dayMarks] = await Promise.all([
    listSchoolAttendanceSessionsForDate(supabase, schoolId, date).catch(() => []),
    listSchoolAttendanceMarksForDate(supabase, schoolId, date).catch(() => []),
  ]);
  return summarizeSchoolAttendanceDay({ date, sessions: daySessions, marks: dayMarks });
});

type WorkspaceInput = {
  schoolId: string;
  userId: string;
  role: SchoolRole;
  selectedDate: string;
  selectedSectionId: string;
};

export const loadAttendanceWorkspace = cache(async (input: WorkspaceInput) => {
  const supabase = await getRequestSupabase();
  const { schoolId, userId, role, selectedDate, selectedSectionId } = input;

  const [sectionsInitial, grades, students, enrolments, sessionsInitial, daySessionsInitial, dayMarks] = await Promise.all([
    listSchoolSections(supabase, schoolId),
    listSchoolGrades(supabase, schoolId),
    listSchoolStudents(supabase, schoolId),
    listSchoolEnrolments(supabase, schoolId),
    listSchoolAttendanceSessions(supabase, schoolId),
    listSchoolAttendanceSessionsForDate(supabase, schoolId, selectedDate),
    listSchoolAttendanceMarksForDate(supabase, schoolId, selectedDate),
  ]);

  let sections = sectionsInitial;
  let sessions = sessionsInitial;
  let daySessions = daySessionsInitial;
  if (role === "teacher") {
    const assignments = await listTeacherSectionAssignments(supabase, schoolId, userId).catch(() => []);
    const allowedSectionIds = new Set(assignments.map((a) => a.sectionId));
    sections = sectionsInitial.filter((section) => allowedSectionIds.has(section.id));
    daySessions = daySessionsInitial.filter((session) => allowedSectionIds.has(session.sectionId));
    sessions = sessionsInitial.filter((session) => allowedSectionIds.has(session.sectionId));
  }

  const daySummary = summarizeSchoolAttendanceDay({
    date: selectedDate,
    sessions: daySessions,
    marks: dayMarks,
  });
  const classRows = buildAttendanceClassRows({
    grades,
    sections,
    enrolments,
    daySessions,
  });

  let attendanceReminders: Awaited<ReturnType<typeof listSchoolAttendanceRemindersForTeacher>> = [];
  if (role === "teacher") {
    attendanceReminders = await listSchoolAttendanceRemindersForTeacher(supabase, schoolId, userId, selectedDate).catch(() => []);
  }

  let activeSession = null;
  let marks: Awaited<ReturnType<typeof listSchoolAttendanceMarks>> = [];
  if (selectedSectionId) {
    try {
      await authorizeSchoolSection(supabase, userId, schoolId, selectedSectionId, "attendance.read");
      activeSession = await getSchoolAttendanceSession(supabase, schoolId, selectedSectionId, selectedDate);
      if (activeSession) {
        marks = await listSchoolAttendanceMarks(supabase, activeSession.id);
      }
    } catch {
      activeSession = null;
      marks = [];
    }
  }

  return {
    sections,
    grades,
    students,
    classRows,
    sessions,
    activeSession,
    marks,
    daySummary,
    attendanceReminders,
  };
});
