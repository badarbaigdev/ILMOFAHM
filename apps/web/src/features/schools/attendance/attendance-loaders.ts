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
import { listSchoolEnrolments, listSchoolStudentsForSection } from "@/features/schools/students/queries";
import { getRequestSupabase } from "@/lib/supabase/request-session";
import type { SchoolRole } from "@/features/schools/authorization";
import type { SchoolStudentRow } from "@/features/schools/students/queries";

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
  const registerMode = Boolean(selectedSectionId);

  const [sectionsInitial, grades, enrolmentsInitial, daySessionsInitial] = await Promise.all([
    listSchoolSections(supabase, schoolId),
    listSchoolGrades(supabase, schoolId),
    listSchoolEnrolments(supabase, schoolId),
    listSchoolAttendanceSessionsForDate(supabase, schoolId, selectedDate),
  ]);

  let sections = sectionsInitial;
  let enrolments = enrolmentsInitial;
  let daySessions = daySessionsInitial;
  if (role === "teacher") {
    const assignments = await listTeacherSectionAssignments(supabase, schoolId, userId).catch(() => []);
    const allowedSectionIds = new Set(assignments.map((a) => a.sectionId));
    sections = sectionsInitial.filter((section) => allowedSectionIds.has(section.id));
    daySessions = daySessionsInitial.filter((session) => allowedSectionIds.has(session.sectionId));
    enrolments = enrolmentsInitial.filter((e) => e.sectionId && allowedSectionIds.has(e.sectionId));
  }

  const classRows = buildAttendanceClassRows({
    grades,
    sections,
    enrolments,
    daySessions,
  });

  let attendanceReminders: Awaited<ReturnType<typeof listSchoolAttendanceRemindersForTeacher>> = [];
  if (role === "teacher" && !registerMode) {
    attendanceReminders = await listSchoolAttendanceRemindersForTeacher(supabase, schoolId, userId, selectedDate).catch(() => []);
  }

  let students: SchoolStudentRow[] = [];
  let sessions: Awaited<ReturnType<typeof listSchoolAttendanceSessions>> = [];
  let activeSession = null;
  let marks: Awaited<ReturnType<typeof listSchoolAttendanceMarks>> = [];
  let daySummary = summarizeSchoolAttendanceDay({
    date: selectedDate,
    sessions: daySessions,
    marks: [],
  });

  if (registerMode) {
    try {
      await authorizeSchoolSection(supabase, userId, schoolId, selectedSectionId, "attendance.read");
      const [session, sectionStudents] = await Promise.all([
        getSchoolAttendanceSession(supabase, schoolId, selectedSectionId, selectedDate),
        listSchoolStudentsForSection(supabase, schoolId, selectedSectionId),
      ]);
      activeSession = session;
      students = sectionStudents;
      if (activeSession) {
        marks = await listSchoolAttendanceMarks(supabase, activeSession.id);
      }
    } catch {
      activeSession = null;
      marks = [];
      students = [];
    }
  } else {
    const [recentSessions, dayMarks] = await Promise.all([
      listSchoolAttendanceSessions(supabase, schoolId, 8),
      listSchoolAttendanceMarksForDate(supabase, schoolId, selectedDate).catch(() => []),
    ]);
    sessions = role === "teacher" ? recentSessions.filter((session) => sections.some((section) => section.id === session.sectionId)) : recentSessions;
    daySummary = summarizeSchoolAttendanceDay({
      date: selectedDate,
      sessions: daySessions,
      marks: dayMarks,
    });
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
