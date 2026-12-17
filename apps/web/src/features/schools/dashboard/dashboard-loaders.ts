import "server-only";

import { cache } from "react";

import {
  countSchoolAttendanceDraftSessions,
  listSchoolAttendanceMarksForDate,
  listSchoolAttendanceSessionsForDate,
} from "@/features/schools/attendance/queries";
import {
  listSchoolAcademicYears as listYears,
  listSchoolGrades as listGrades,
  listSchoolSections as listSections,
} from "@/features/schools/academic/queries";
import { summarizeSchoolAttendanceDay } from "@/features/schools/attendance/summary";
import { resolveSchoolPlanVariant, type SchoolPlanVariant } from "@/features/billing/plan-catalog";
import { ensureSchoolBillingSubscription, getCurrentSchoolSubscription } from "@/features/schools/billing/queries";
import type { SchoolRecord } from "@/features/schools/context";
import {
  loadAbsentStudentsParentContacts,
  loadDashboardNotices,
  loadDashboardUpcomingEvents,
  loadFacultyOnLeave,
} from "@/features/schools/dashboard/dashboard-insights";
import { listSchoolFeeCharges } from "@/features/schools/fees/queries";
import { summarizeFeeCharges } from "@/features/schools/fees/summary";
import { loadSetupGuideProgressWithPrefetch } from "@/features/schools/setup-guide/evaluate";
import { isLahoreStandardStructureComplete } from "@/features/schools/academic/starter-defaults";
import { listTeacherSectionAssignments } from "@/features/schools/teacher-assignments/queries";
import { listSchoolTeachers } from "@/features/schools/teachers/queries";
import type { SchoolEnrolmentRow, SchoolStudentRow } from "@/features/schools/students/queries";
import { listSchoolEnrolments, listSchoolStudents } from "@/features/schools/students/queries";
import type { SchoolTeacherRow } from "@/features/schools/teachers/queries";
import type { SchoolRole } from "@/features/schools/authorization";
import { getRequestProfileLabel, getRequestSupabase } from "@/lib/supabase/request-session";

/** Per-request dedupe for dashboard core lists (metrics + charts). */
export const loadDashboardCoreLists = cache(
  async (
    schoolId: string,
    today: string,
    role: SchoolRole,
    userId: string,
    flags: { loadStudents: boolean; loadTeachers: boolean; loadFees: boolean; loadAttendance: boolean },
  ) => {
    const supabase = await getRequestSupabase();
    const [students, teachers, enrolments, charges, draftCount, daySessions, dayMarks, assignments] = await Promise.all([
      flags.loadStudents ? listSchoolStudents(supabase, schoolId) : Promise.resolve([] as SchoolStudentRow[]),
      flags.loadTeachers ? listSchoolTeachers(supabase, schoolId) : Promise.resolve([] as SchoolTeacherRow[]),
      flags.loadStudents ? listSchoolEnrolments(supabase, schoolId) : Promise.resolve([] as SchoolEnrolmentRow[]),
      flags.loadFees ? listSchoolFeeCharges(supabase, schoolId).catch(() => []) : Promise.resolve([]),
      flags.loadAttendance ? countSchoolAttendanceDraftSessions(supabase, schoolId).catch(() => 0) : Promise.resolve(0),
      flags.loadAttendance ? listSchoolAttendanceSessionsForDate(supabase, schoolId, today).catch(() => []) : Promise.resolve([]),
      flags.loadAttendance ? listSchoolAttendanceMarksForDate(supabase, schoolId, today).catch(() => []) : Promise.resolve([]),
      role === "teacher" ? listTeacherSectionAssignments(supabase, schoolId, userId).catch(() => []) : Promise.resolve([]),
    ]);

    const feeSummary = summarizeFeeCharges(charges);
    const attendanceDay = summarizeSchoolAttendanceDay({ date: today, sessions: daySessions, marks: dayMarks });
    const studentStatus = students.reduce<Record<string, number>>((acc, s) => {
      acc[s.status] = (acc[s.status] ?? 0) + 1;
      return acc;
    }, {});

    return {
      students,
      teachers,
      enrolments,
      studentCount: students.length,
      teacherCount: teachers.filter((t) => t.status === "active").length,
      enrolmentCount: enrolments.filter((e) => e.status === "enrolled").length,
      feeSummary,
      attendanceOpen: draftCount,
      attendanceDay,
      studentStatus,
      teacherAssignments: assignments,
      dayMarks,
      daySessions,
    };
  },
);

export const loadDashboardWelcomeData = cache(async (userId: string, role: SchoolRole, schoolId: string) => {
  const supabase = await getRequestSupabase();
  const profileLabel = await getRequestProfileLabel(userId);
  let ownerPlanVariant: SchoolPlanVariant | null = null;
  if (role === "owner") {
    try {
      await ensureSchoolBillingSubscription(supabase, schoolId).catch(() => {});
      const subscription = await getCurrentSchoolSubscription(supabase, schoolId);
      if (subscription) {
        ownerPlanVariant = resolveSchoolPlanVariant({
          planId: subscription.planId,
          planName: subscription.planName,
        });
      }
    } catch {
      ownerPlanVariant = null;
    }
  }
  return { profileLabel, ownerPlanVariant };
});

export const loadDashboardInsightsBundle = cache(async (schoolId: string, today: string) => {
  const supabase = await getRequestSupabase();
  const [facultyOnLeave, upcomingEvents, notices] = await Promise.all([
    loadFacultyOnLeave(supabase, schoolId),
    loadDashboardUpcomingEvents(supabase, schoolId, today),
    loadDashboardNotices(supabase, schoolId),
  ]);
  return { facultyOnLeave, upcomingEvents, notices };
});

export const loadDashboardAbsentContacts = cache(
  async (
    schoolId: string,
    today: string,
    prefetch: {
      marks: Awaited<ReturnType<typeof listSchoolAttendanceMarksForDate>>;
      sessions: Awaited<ReturnType<typeof listSchoolAttendanceSessionsForDate>>;
      students: SchoolStudentRow[];
    },
  ) => {
    const supabase = await getRequestSupabase();
    return loadAbsentStudentsParentContacts(supabase, schoolId, today, prefetch);
  },
);

export const loadDashboardSetupBanners = cache(
  async (
    schoolId: string,
    school: SchoolRecord,
    flags: { loadSetupGuide: boolean; loadAcademicBanner: boolean },
    prefetch: { students: SchoolStudentRow[]; teachers: SchoolTeacherRow[]; enrolments: SchoolEnrolmentRow[] },
  ) => {
    const supabase = await getRequestSupabase();
    const [setupGuideProgress, academicRes] = await Promise.all([
      flags.loadSetupGuide ? loadSetupGuideProgressWithPrefetch(supabase, schoolId, school, prefetch) : Promise.resolve(null),
      flags.loadAcademicBanner
        ? Promise.all([listYears(supabase, schoolId), listGrades(supabase, schoolId), listSections(supabase, schoolId)])
        : Promise.resolve(null),
    ]);

    let hasAcademicYear = true;
    let hasGrade = true;
    let hasSection = true;
    if (academicRes) {
      const [years, grades, sections] = academicRes;
      hasAcademicYear = years.length > 0;
      const standardReady = isLahoreStandardStructureComplete(grades, sections);
      hasGrade = standardReady;
      hasSection = standardReady;
    } else if (flags.loadAcademicBanner) {
      hasAcademicYear = false;
      hasGrade = false;
      hasSection = false;
    }

    return { setupGuideProgress, hasAcademicYear, hasGrade, hasSection };
  },
);
