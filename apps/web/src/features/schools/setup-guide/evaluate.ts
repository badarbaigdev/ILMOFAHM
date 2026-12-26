import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { listSchoolAcademicYears, listSchoolGrades, listSchoolSections } from "@/features/schools/academic/queries";
import { listSchoolAttendanceSessions } from "@/features/schools/attendance/queries";
import type { SchoolRecord } from "@/features/schools/context";
import { listSchoolTeachers } from "@/features/schools/teachers/queries";
import type { SchoolEnrolmentRow, SchoolStudentRow } from "@/features/schools/students/queries";
import { listSchoolEnrolments, listSchoolStudents } from "@/features/schools/students/queries";
import type { SchoolTeacherRow } from "@/features/schools/teachers/queries";

import { isSchoolProfileStepComplete, type SetupGuideStepProgress } from "./steps";

export type SetupGuideCountSnapshot = {
  academicYearCount: number;
  gradeCount: number;
  sectionCount: number;
  activeTeacherCount: number;
  teacherAssignmentCount: number;
  studentCount: number;
  enrolledCount: number;
  submittedAttendanceCount: number;
};

export function evaluateSetupGuideProgressFromCounts(school: SchoolRecord, counts: SetupGuideCountSnapshot): SetupGuideStepProgress {
  return {
    profile: isSchoolProfileStepComplete(school),
    academic_year: counts.academicYearCount > 0,
    classes: counts.gradeCount > 0,
    sections: counts.sectionCount > 0,
    teachers: counts.activeTeacherCount > 0 && counts.teacherAssignmentCount > 0,
    students: counts.studentCount > 0 && counts.enrolledCount > 0,
    attendance: counts.submittedAttendanceCount > 0,
  };
}

export async function loadSetupGuideCountSnapshot(supabase: SupabaseClient, schoolId: string): Promise<SetupGuideCountSnapshot> {
  const [years, grades, sections, teachers, students, enrolments, sessions, assignments] = await Promise.all([
    listSchoolAcademicYears(supabase, schoolId).catch(() => []),
    listSchoolGrades(supabase, schoolId).catch(() => []),
    listSchoolSections(supabase, schoolId).catch(() => []),
    listSchoolTeachers(supabase, schoolId).catch(() => []),
    listSchoolStudents(supabase, schoolId).catch(() => []),
    listSchoolEnrolments(supabase, schoolId).catch(() => []),
    listSchoolAttendanceSessions(supabase, schoolId, 30).catch(() => []),
    supabase
      .from("school_teacher_section_assignments")
      .select("id", { count: "exact", head: true })
      .eq("school_id", schoolId)
      .then((r) => (r.error ? { count: 0 } : { count: r.count ?? 0 })),
  ]);

  return {
    academicYearCount: years.length,
    gradeCount: grades.length,
    sectionCount: sections.filter((s) => s.status === "active").length,
    activeTeacherCount: teachers.filter((t) => t.status === "active").length,
    teacherAssignmentCount: typeof assignments === "object" && "count" in assignments ? Number(assignments.count) || 0 : 0,
    studentCount: students.length,
    enrolledCount: enrolments.filter((e) => e.status === "enrolled").length,
    submittedAttendanceCount: sessions.filter((s) => s.status === "submitted").length,
  };
}

export async function loadSetupGuideProgress(supabase: SupabaseClient, schoolId: string, school: SchoolRecord): Promise<SetupGuideStepProgress> {
  const counts = await loadSetupGuideCountSnapshot(supabase, schoolId);
  return evaluateSetupGuideProgressFromCounts(school, counts);
}

type SetupGuidePrefetch = {
  students: SchoolStudentRow[];
  teachers: SchoolTeacherRow[];
  enrolments: SchoolEnrolmentRow[];
};

/** Reuses student/teacher/enrolment lists already loaded on the dashboard. */
export async function loadSetupGuideProgressWithPrefetch(
  supabase: SupabaseClient,
  schoolId: string,
  school: SchoolRecord,
  prefetch: SetupGuidePrefetch,
): Promise<SetupGuideStepProgress> {
  const [years, grades, sections, sessions, assignments] = await Promise.all([
    listSchoolAcademicYears(supabase, schoolId).catch(() => []),
    listSchoolGrades(supabase, schoolId).catch(() => []),
    listSchoolSections(supabase, schoolId).catch(() => []),
    listSchoolAttendanceSessions(supabase, schoolId, 30).catch(() => []),
    supabase
      .from("school_teacher_section_assignments")
      .select("id", { count: "exact", head: true })
      .eq("school_id", schoolId)
      .then((r) => (r.error ? { count: 0 } : { count: r.count ?? 0 })),
  ]);

  return evaluateSetupGuideProgressFromCounts(school, {
    academicYearCount: years.length,
    gradeCount: grades.length,
    sectionCount: sections.filter((s) => s.status === "active").length,
    activeTeacherCount: prefetch.teachers.filter((t) => t.status === "active").length,
    teacherAssignmentCount: typeof assignments === "object" && "count" in assignments ? Number(assignments.count) || 0 : 0,
    studentCount: prefetch.students.length,
    enrolledCount: prefetch.enrolments.filter((e) => e.status === "enrolled").length,
    submittedAttendanceCount: sessions.filter((s) => s.status === "submitted").length,
  });
}
