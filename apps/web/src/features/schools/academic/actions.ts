"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { validateGradeInput, validateSectionInput, validateSubjectInput } from "@/features/academic/school/validate";
import { validateAcademicTermInput, validateAcademicYearInput } from "@/features/academic/years/validate";
import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import {
  defaultAcademicYearBounds,
  isLahoreStandardStructureComplete,
  LAHORE_STANDARD_DEFAULT_SECTION,
  LAHORE_STANDARD_GRADES,
} from "@/features/schools/academic/starter-defaults";
import { listSchoolAcademicYears, listSchoolGrades, listSchoolSections } from "@/features/schools/academic/queries";
import type { SupabaseClient } from "@supabase/supabase-js";

import { createServerSupabaseClient } from "@/lib/supabase/server";

export type SchoolAcademicSectionCreated = {
  gradeId: string;
  gradeName: string;
  sectionName: string;
};

export type SchoolAcademicActionState = {
  error: string | null;
  success: string | null;
  sectionCreated?: SchoolAcademicSectionCreated | null;
};

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function revalidateAcademic(schoolId: string) {
  revalidatePath("/school/academic");
  revalidatePath(`/school/academic?school=${schoolId}`);
  revalidatePath("/school");
  revalidatePath("/school/students");
}

function schoolWorkflowRpcError(message: string | undefined): string | null {
  if (!message) return null;
  if (message.includes("school or mixed") || message.includes("Students require")) {
    return (
      "This school type cannot use classes yet. If you registered as an academy, " +
      "contact ILMOFAHM support to enable classes for your school, then try again."
    );
  }
  return null;
}

async function authorizeSchoolClassStructure(supabase: SupabaseClient, userId: string, schoolId: string) {
  await authorizeSchool(supabase, userId, schoolId, "academic.structure.manage");
}

async function requireUser(schoolId: string) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/auth/sign-in?next=${encodeURIComponent(`/school/academic?school=${schoolId}`)}`);
  }
  return { supabase, user };
}

export async function createSchoolAcademicYearAction(_prev: SchoolAcademicActionState, formData: FormData): Promise<SchoolAcademicActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  if (!isUuid(schoolId)) {
    return { error: "School is required.", success: null };
  }

  const validated = validateAcademicYearInput({
    name: String(formData.get("name") ?? ""),
    startsOn: String(formData.get("starts_on") ?? ""),
    endsOn: String(formData.get("ends_on") ?? ""),
    status: String(formData.get("status") ?? "planned"),
    makeCurrent: formData.get("make_current") === "on",
  });
  if (!validated.ok) {
    return { error: validated.error, success: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "academic.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc("create_school_academic_year", {
    p_school_id: schoolId,
    p_name: validated.value.name,
    p_starts_on: validated.value.startsOn,
    p_ends_on: validated.value.endsOn,
    p_status: validated.value.status,
    p_make_current: validated.value.makeCurrent,
  });

  if (error) {
    if (error.message?.includes("Not authorized")) {
      return {
        error: "You are not allowed to manage academic years.",
        success: null,
      };
    }
    if (error.code === "23505" || error.message?.includes("unique")) {
      return {
        error: "An academic year with that name already exists.",
        success: null,
      };
    }
    return {
      error: error.message || "Could not create academic year.",
      success: null,
    };
  }

  revalidateAcademic(schoolId);
  return { error: null, success: "Academic year created." };
}

export async function updateSchoolAcademicYearAction(_prev: SchoolAcademicActionState, formData: FormData): Promise<SchoolAcademicActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const academicYearId = String(formData.get("academic_year_id") ?? "").trim();
  if (!isUuid(schoolId) || !isUuid(academicYearId)) {
    return { error: "Academic year is required.", success: null };
  }

  const validated = validateAcademicYearInput({
    name: String(formData.get("name") ?? ""),
    startsOn: String(formData.get("starts_on") ?? ""),
    endsOn: String(formData.get("ends_on") ?? ""),
    status: String(formData.get("status") ?? "planned"),
    makeCurrent: formData.get("make_current") === "on",
  });
  if (!validated.ok) {
    return { error: validated.error, success: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "academic.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc("update_school_academic_year", {
    p_academic_year_id: academicYearId,
    p_name: validated.value.name,
    p_starts_on: validated.value.startsOn,
    p_ends_on: validated.value.endsOn,
    p_status: validated.value.status,
    p_make_current: validated.value.makeCurrent,
  });

  if (error) {
    if (error.message?.includes("Not authorized")) {
      return {
        error: "You are not allowed to manage academic years.",
        success: null,
      };
    }
    if (error.code === "23505" || error.message?.includes("unique")) {
      return {
        error: "An academic year with that name already exists.",
        success: null,
      };
    }
    return {
      error: error.message || "Could not update academic year.",
      success: null,
    };
  }

  revalidateAcademic(schoolId);
  return { error: null, success: "Academic year updated." };
}

export async function createSchoolAcademicTermAction(_prev: SchoolAcademicActionState, formData: FormData): Promise<SchoolAcademicActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const academicYearId = String(formData.get("academic_year_id") ?? "").trim();
  if (!isUuid(schoolId) || !isUuid(academicYearId)) {
    return { error: "Academic year is required.", success: null };
  }

  const validated = validateAcademicTermInput({
    name: String(formData.get("name") ?? ""),
    startsOn: String(formData.get("starts_on") ?? ""),
    endsOn: String(formData.get("ends_on") ?? ""),
    sortOrder: String(formData.get("sort_order") ?? "1"),
  });
  if (!validated.ok) {
    return { error: validated.error, success: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "academic.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc("create_school_academic_term", {
    p_academic_year_id: academicYearId,
    p_name: validated.value.name,
    p_starts_on: validated.value.startsOn,
    p_ends_on: validated.value.endsOn,
    p_sort_order: validated.value.sortOrder,
  });

  if (error) {
    if (error.message?.includes("Not authorized")) {
      return {
        error: "You are not allowed to manage academic terms.",
        success: null,
      };
    }
    if (error.message?.includes("fall within")) {
      return {
        error: "Term dates must fall within the academic year.",
        success: null,
      };
    }
    if (error.code === "23505" || error.message?.includes("unique")) {
      return {
        error: "A term with that name already exists for this year.",
        success: null,
      };
    }
    return {
      error: error.message || "Could not create term.",
      success: null,
    };
  }

  revalidateAcademic(schoolId);
  return { error: null, success: "Term created." };
}

export async function createSchoolGradeAction(_prev: SchoolAcademicActionState, formData: FormData): Promise<SchoolAcademicActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  if (!isUuid(schoolId)) {
    return { error: "School is required.", success: null };
  }

  const validated = validateGradeInput({
    name: String(formData.get("name") ?? ""),
    code: String(formData.get("code") ?? ""),
    sortOrder: String(formData.get("sort_order") ?? "1"),
  });
  if (!validated.ok) {
    return { error: validated.error, success: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchoolClassStructure(supabase, user.id, schoolId);
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc("create_school_grade", {
    p_school_id: schoolId,
    p_name: validated.value.name,
    p_code: validated.value.code,
    p_sort_order: validated.value.sortOrder,
  });

  if (error) {
    const workflow = schoolWorkflowRpcError(error.message);
    if (workflow) {
      return { error: workflow, success: null };
    }
    if (error.message?.includes("Not authorized")) {
      return { error: "You are not allowed to manage grades.", success: null };
    }
    if (error.code === "23505") {
      return { error: "A grade with that name already exists.", success: null };
    }
    return { error: error.message || "Could not create grade.", success: null };
  }

  revalidateAcademic(schoolId);
  return { error: null, success: "Grade created." };
}

export async function createSchoolSectionAction(_prev: SchoolAcademicActionState, formData: FormData): Promise<SchoolAcademicActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const gradeId = String(formData.get("grade_id") ?? "").trim();
  if (!isUuid(schoolId) || !isUuid(gradeId)) {
    return { error: "Grade is required.", success: null };
  }

  const validated = validateSectionInput({
    name: String(formData.get("name") ?? ""),
    capacity: String(formData.get("capacity") ?? ""),
  });
  if (!validated.ok) {
    return { error: validated.error, success: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchoolClassStructure(supabase, user.id, schoolId);
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc("create_school_section", {
    p_grade_id: gradeId,
    p_name: validated.value.name,
    p_capacity: validated.value.capacity,
  });

  if (error) {
    if (error.message?.includes("Not authorized")) {
      return {
        error: "You are not allowed to manage sections.",
        success: null,
        sectionCreated: null,
      };
    }
    if (error.code === "23505") {
      return {
        error: "A section with that name already exists for this grade.",
        success: null,
        sectionCreated: null,
      };
    }
    return {
      error: error.message || "Could not create section.",
      success: null,
      sectionCreated: null,
    };
  }

  const { data: gradeRow } = await supabase.from("school_grades").select("name").eq("id", gradeId).eq("school_id", schoolId).maybeSingle();

  revalidateAcademic(schoolId);
  return {
    error: null,
    success: null,
    sectionCreated: {
      gradeId,
      gradeName: String(gradeRow?.name ?? "this class"),
      sectionName: validated.value.name,
    },
  };
}

export async function createSchoolSubjectAction(_prev: SchoolAcademicActionState, formData: FormData): Promise<SchoolAcademicActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  if (!isUuid(schoolId)) {
    return { error: "School is required.", success: null };
  }

  const validated = validateSubjectInput({
    name: String(formData.get("name") ?? ""),
    code: String(formData.get("code") ?? ""),
  });
  if (!validated.ok) {
    return { error: validated.error, success: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "academic.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc("create_school_subject", {
    p_school_id: schoolId,
    p_name: validated.value.name,
    p_code: validated.value.code,
  });

  if (error) {
    if (error.message?.includes("school or mixed")) {
      return {
        error: "Subjects are only available for school or mixed institutions.",
        success: null,
      };
    }
    if (error.message?.includes("Not authorized")) {
      return {
        error: "You are not allowed to manage subjects.",
        success: null,
      };
    }
    if (error.code === "23505") {
      return {
        error: "A subject with that name already exists.",
        success: null,
      };
    }
    return {
      error: error.message || "Could not create subject.",
      success: null,
    };
  }

  revalidateAcademic(schoolId);
  return { error: null, success: "Subject created." };
}

export async function archiveSchoolGradeAction(_prev: SchoolAcademicActionState, formData: FormData): Promise<SchoolAcademicActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const gradeId = String(formData.get("grade_id") ?? "").trim();
  if (!isUuid(schoolId) || !isUuid(gradeId)) {
    return { error: "Grade is required.", success: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchoolClassStructure(supabase, user.id, schoolId);
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc("archive_school_grade", {
    p_grade_id: gradeId,
  });

  if (error) {
    if (error.message?.includes("Not authorized")) {
      return { error: "You are not allowed to manage grades.", success: null };
    }
    return {
      error: error.message || "Could not archive grade.",
      success: null,
    };
  }

  revalidateAcademic(schoolId);
  return { error: null, success: "Grade archived." };
}

export async function updateSchoolGradeAction(_prev: SchoolAcademicActionState, formData: FormData): Promise<SchoolAcademicActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const gradeId = String(formData.get("grade_id") ?? "").trim();
  if (!isUuid(schoolId) || !isUuid(gradeId)) {
    return { error: "Grade is required.", success: null };
  }

  const validated = validateGradeInput({
    name: String(formData.get("name") ?? ""),
    code: String(formData.get("code") ?? ""),
    sortOrder: String(formData.get("sort_order") ?? "1"),
  });
  if (!validated.ok) {
    return { error: validated.error, success: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchoolClassStructure(supabase, user.id, schoolId);
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc("update_school_grade", {
    p_grade_id: gradeId,
    p_name: validated.value.name,
    p_code: validated.value.code,
    p_sort_order: validated.value.sortOrder,
  });

  if (error) {
    if (error.message?.includes("Not authorized")) {
      return { error: "You are not allowed to manage grades.", success: null };
    }
    if (error.code === "23505") {
      return { error: "A grade with that name already exists.", success: null };
    }
    return { error: error.message || "Could not update grade.", success: null };
  }

  revalidateAcademic(schoolId);
  return { error: null, success: "Grade updated." };
}

export async function updateSchoolSectionAction(_prev: SchoolAcademicActionState, formData: FormData): Promise<SchoolAcademicActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const sectionId = String(formData.get("section_id") ?? "").trim();
  if (!isUuid(schoolId) || !isUuid(sectionId)) {
    return { error: "Section is required.", success: null };
  }

  const validated = validateSectionInput({
    name: String(formData.get("name") ?? ""),
    capacity: String(formData.get("capacity") ?? ""),
  });
  if (!validated.ok) {
    return { error: validated.error, success: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchoolClassStructure(supabase, user.id, schoolId);
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc("update_school_section", {
    p_section_id: sectionId,
    p_name: validated.value.name,
    p_capacity: validated.value.capacity,
  });

  if (error) {
    if (error.message?.includes("Not authorized")) {
      return {
        error: "You are not allowed to manage sections.",
        success: null,
      };
    }
    if (error.code === "23505") {
      return {
        error: "A section with that name already exists for this grade.",
        success: null,
      };
    }
    return {
      error: error.message || "Could not update section.",
      success: null,
    };
  }

  revalidateAcademic(schoolId);
  return { error: null, success: "Section updated." };
}

export async function archiveSchoolSectionAction(_prev: SchoolAcademicActionState, formData: FormData): Promise<SchoolAcademicActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const sectionId = String(formData.get("section_id") ?? "").trim();
  if (!isUuid(schoolId) || !isUuid(sectionId)) {
    return { error: "Section is required.", success: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchoolClassStructure(supabase, user.id, schoolId);
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc("archive_school_section", {
    p_section_id: sectionId,
  });

  if (error) {
    if (error.message?.includes("Not authorized")) {
      return {
        error: "You are not allowed to manage sections.",
        success: null,
      };
    }
    return {
      error: error.message || "Could not archive section.",
      success: null,
    };
  }

  revalidateAcademic(schoolId);
  return { error: null, success: "Section archived." };
}

export async function seedSchoolAcademicStarterAction(_prev: SchoolAcademicActionState, formData: FormData): Promise<SchoolAcademicActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  if (!isUuid(schoolId)) {
    return { error: "School is required.", success: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "academic.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  let years;
  let grades;
  let sections;
  try {
    [years, grades, sections] = await Promise.all([
      listSchoolAcademicYears(supabase, schoolId),
      listSchoolGrades(supabase, schoolId),
      listSchoolSections(supabase, schoolId),
    ]);
  } catch {
    return {
      error: "Could not read academic structure.",
      success: null,
    };
  }

  if (years.length > 0 && isLahoreStandardStructureComplete(grades, sections)) {
    return {
      error: null,
      success: "Standard Lahore classes are already set up (Playgroup–Class 10, Section A). Enrol students when ready.",
    };
  }

  if (years.length === 0) {
    const { name, startsOn, endsOn } = defaultAcademicYearBounds();
    const { error } = await supabase.rpc("create_school_academic_year", {
      p_school_id: schoolId,
      p_name: name,
      p_starts_on: startsOn,
      p_ends_on: endsOn,
      p_status: "active",
      p_make_current: true,
    });
    if (error) {
      const workflow = schoolWorkflowRpcError(error.message);
      return {
        error: workflow ?? error.message ?? "Could not create academic year.",
        success: null,
      };
    }
    years = await listSchoolAcademicYears(supabase, schoolId);
  }

  let gradesCreated = 0;
  let sectionsCreated = 0;

  for (const def of LAHORE_STANDARD_GRADES) {
    let grade = grades.find((g) => g.status === "active" && g.name === def.name);
    if (!grade) {
      const { data, error } = await supabase.rpc("create_school_grade", {
        p_school_id: schoolId,
        p_name: def.name,
        p_code: def.code,
        p_sort_order: def.sortOrder,
      });
      if (error) {
        if (error.code === "23505" || error.message?.includes("unique")) {
          grades = await listSchoolGrades(supabase, schoolId);
          grade = grades.find((g) => g.name === def.name);
        } else {
          const workflow = schoolWorkflowRpcError(error.message);
          return {
            error: workflow ?? error.message ?? `Could not create ${def.name}.`,
            success: null,
          };
        }
      } else {
        gradesCreated += 1;
        const row = Array.isArray(data) ? data[0] : data;
        const gradeId = (row as { grade_id?: string } | undefined)?.grade_id;
        grades = await listSchoolGrades(supabase, schoolId);
        grade = grades.find((g) => g.id === gradeId) ?? grades.find((g) => g.name === def.name);
      }
    }

    if (!grade) {
      return {
        error: `${def.name} could not be created or loaded.`,
        success: null,
      };
    }

    const hasSectionA = sections.some((s) => s.gradeId === grade!.id && s.status === "active" && s.name === LAHORE_STANDARD_DEFAULT_SECTION);
    if (!hasSectionA) {
      const { error } = await supabase.rpc("create_school_section", {
        p_grade_id: grade.id,
        p_name: LAHORE_STANDARD_DEFAULT_SECTION,
        p_capacity: null,
      });
      if (error) {
        const workflow = schoolWorkflowRpcError(error.message);
        return {
          error: workflow ?? error.message ?? `Could not create Section ${LAHORE_STANDARD_DEFAULT_SECTION} for ${def.name}.`,
          success: null,
        };
      }
      sectionsCreated += 1;
      sections = await listSchoolSections(supabase, schoolId);
    }
  }

  revalidateAcademic(schoolId);
  const createdNote =
    gradesCreated > 0 || sectionsCreated > 0
      ? ` Added ${gradesCreated} class${gradesCreated === 1 ? "" : "es"} and ${sectionsCreated} section${sectionsCreated === 1 ? "" : "s"}.`
      : "";
  return {
    error: null,
    success: `Standard Lahore classes are ready (Playgroup–Class 10, Section A each). No students or attendance yet — enrol students next.${createdNote}`,
  };
}
