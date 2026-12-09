import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

export type TeacherSectionAssignmentRow = {
  userId: string;
  sectionId: string;
  gradeName: string;
  sectionName: string;
};

export async function listTeacherSectionAssignments(
  supabase: SupabaseClient,
  schoolId: string,
  teacherUserId?: string,
): Promise<TeacherSectionAssignmentRow[]> {
  let query = supabase
    .from("school_teacher_section_assignments")
    .select(
      `
      user_id,
      section_id,
      school_sections!inner (
        name,
        school_grades!inner ( name )
      )
    `,
    )
    .eq("school_id", schoolId);

  if (teacherUserId) {
    query = query.eq("user_id", teacherUserId);
  }

  const { data, error } = await query;
  if (error) {
    throw error;
  }

  return (data ?? []).map((row) => {
    const sectionJoin = row.school_sections;
    const section = Array.isArray(sectionJoin) ? sectionJoin[0] : sectionJoin;
    const gradeJoin = section?.school_grades;
    const grade = Array.isArray(gradeJoin) ? gradeJoin[0] : gradeJoin;
    return {
      userId: String(row.user_id),
      sectionId: String(row.section_id),
      sectionName: section?.name ? String(section.name) : "Section",
      gradeName: grade?.name ? String(grade.name) : "Grade",
    };
  });
}
