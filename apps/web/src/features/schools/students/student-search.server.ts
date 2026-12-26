import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { authorizeSchool, authorizeSchoolStudent } from "@/features/schools/authorization";
import { getSchoolStudent } from "@/features/schools/students/queries";
import {
  escapeIlikePattern,
  type StudentAttendanceSummary,
  type StudentExamResultLine,
  type StudentSearchDetail,
  type StudentSearchHit,
} from "@/features/schools/students/student-search.shared";

export async function searchSchoolStudentsForHeader(
  supabase: SupabaseClient,
  schoolId: string,
  query: string,
  limit = 8,
): Promise<StudentSearchHit[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const safe = escapeIlikePattern(q.replace(/,/g, " ").trim());
  const pattern = `%${safe}%`;
  const { data, error } = await supabase
    .from("school_students")
    .select("id, student_number, first_name, last_name, status, photo_url")
    .eq("school_id", schoolId)
    .or(`first_name.ilike."${pattern}",last_name.ilike."${pattern}",student_number.ilike."${pattern}"`)
    .order("last_name", { ascending: true })
    .limit(limit);

  if (error) {
    throw new Error("Could not search students.");
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    studentNumber: row.student_number,
    firstName: row.first_name,
    lastName: row.last_name,
    photoUrl: row.photo_url == null ? null : String(row.photo_url),
    status: row.status,
  }));
}

function summarizeAttendance(rows: Array<{ status: string }>): StudentAttendanceSummary {
  const summary: StudentAttendanceSummary = { present: 0, absent: 0, late: 0, total: 0 };
  for (const row of rows) {
    summary.total += 1;
    if (row.status === "present" || row.status === "half_day") {
      summary.present += 1;
    } else if (row.status === "absent") {
      summary.absent += 1;
    } else if (row.status === "late") {
      summary.late += 1;
      summary.present += 1;
    }
  }
  return summary;
}

function percentToGrade(percent: number, bands: Array<{ minPercent: number; maxPercent: number; gradeLabel: string }>): string | null {
  for (const band of bands) {
    if (percent >= band.minPercent && percent <= band.maxPercent) {
      return band.gradeLabel;
    }
  }
  return null;
}

export async function loadStudentSearchDetail(
  supabase: SupabaseClient,
  userId: string,
  schoolId: string,
  studentId: string,
): Promise<StudentSearchDetail> {
  await authorizeSchoolStudent(supabase, userId, schoolId, studentId, "student.read");

  const student = await getSchoolStudent(supabase, schoolId, studentId);
  if (!student) {
    throw new Error("Student not found.");
  }

  const [{ data: enrolRows }, { data: attendanceRows }, { data: markRows }, { data: bandRows }] = await Promise.all([
    supabase
      .from("school_enrolments")
      .select("grade_id, section_id, status")
      .eq("school_id", schoolId)
      .eq("student_id", studentId)
      .order("enrolled_on", { ascending: false })
      .limit(1),
    supabase.from("school_attendance_marks").select("status").eq("school_id", schoolId).eq("student_id", studentId),
    supabase
      .from("school_exam_marks")
      .select("marks_obtained, remarks, paper_id, updated_at")
      .eq("school_id", schoolId)
      .eq("student_id", studentId)
      .order("updated_at", { ascending: false })
      .limit(24),
    supabase.from("school_grading_bands").select("min_percent, max_percent, grade_label").eq("school_id", schoolId),
  ]);

  const enrolment = enrolRows?.[0] ?? null;
  let classLabel = "—";
  if (enrolment) {
    const [{ data: grade }, { data: section }] = await Promise.all([
      supabase.from("school_grades").select("name").eq("id", enrolment.grade_id).maybeSingle(),
      enrolment.section_id
        ? supabase.from("school_sections").select("name").eq("id", enrolment.section_id).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);
    const gradeName = grade?.name ?? null;
    const sectionName = section?.name ?? null;
    if (gradeName) {
      classLabel = sectionName ? `${gradeName} (${sectionName})` : gradeName;
    }
  }

  const paperIds = [...new Set((markRows ?? []).map((m) => m.paper_id as string))];
  const papersById = new Map<string, { examinationId: string; subjectId: string; maxMarks: number; gradeId: string; sectionId: string | null }>();
  if (paperIds.length > 0) {
    const { data: papers } = await supabase
      .from("school_exam_papers")
      .select("id, examination_id, subject_id, max_marks, grade_id, section_id")
      .in("id", paperIds);
    for (const paper of papers ?? []) {
      papersById.set(paper.id, {
        examinationId: paper.examination_id,
        subjectId: paper.subject_id,
        maxMarks: Number(paper.max_marks),
        gradeId: paper.grade_id,
        sectionId: paper.section_id,
      });
    }
  }

  const examIds = [...new Set([...papersById.values()].map((p) => p.examinationId))];
  const subjectIds = [...new Set([...papersById.values()].map((p) => p.subjectId))];
  const examsById = new Map<string, string>();
  const subjectsById = new Map<string, string>();

  await Promise.all([
    examIds.length > 0
      ? supabase
          .from("school_examinations")
          .select("id, name")
          .in("id", examIds)
          .then(({ data }) => {
            for (const row of data ?? []) examsById.set(row.id, row.name);
          })
      : Promise.resolve(),
    subjectIds.length > 0
      ? supabase
          .from("school_subjects")
          .select("id, name")
          .in("id", subjectIds)
          .then(({ data }) => {
            for (const row of data ?? []) subjectsById.set(row.id, row.name);
          })
      : Promise.resolve(),
  ]);

  const bands = (bandRows ?? []).map((b) => ({
    minPercent: Number(b.min_percent),
    maxPercent: Number(b.max_percent),
    gradeLabel: String(b.grade_label),
  }));

  const examResults: StudentExamResultLine[] = [];
  const teacherRemarks: StudentSearchDetail["teacherRemarks"] = [];

  for (const mark of markRows ?? []) {
    const paper = papersById.get(mark.paper_id as string);
    if (!paper) continue;
    const examinationName = examsById.get(paper.examinationId) ?? "Examination";
    const subjectName = subjectsById.get(paper.subjectId) ?? "Subject";
    const marksObtained = mark.marks_obtained == null ? null : Number(mark.marks_obtained);
    const maxMarks = paper.maxMarks;
    const percent = marksObtained == null || maxMarks <= 0 ? null : (marksObtained / maxMarks) * 100;
    const gradeLabel = percent == null ? null : percentToGrade(percent, bands);
    const remarks = mark.remarks == null ? null : String(mark.remarks).trim() || null;

    examResults.push({
      examinationName,
      subjectName,
      marksObtained,
      maxMarks,
      gradeLabel,
      remarks,
    });

    if (remarks) {
      teacherRemarks.push({ examinationName, subjectName, remarks });
    }
  }

  const profileHref = `/school/students/${student.id}?school=${encodeURIComponent(schoolId)}`;

  return {
    student: {
      id: student.id,
      studentNumber: student.studentNumber,
      firstName: student.firstName,
      lastName: student.lastName,
      photoUrl: student.photoUrl,
      status: student.status,
      dateOfBirth: student.dateOfBirth,
      gender: student.gender,
    },
    classLabel,
    enrolmentStatus: enrolment?.status ?? null,
    attendance: summarizeAttendance(attendanceRows ?? []),
    examResults: examResults.slice(0, 8),
    teacherRemarks: teacherRemarks.slice(0, 6),
    profileHref,
  };
}

export async function requireStudentSearchAccess(supabase: SupabaseClient, userId: string, schoolId: string) {
  return authorizeSchool(supabase, userId, schoolId, "student.read");
}
