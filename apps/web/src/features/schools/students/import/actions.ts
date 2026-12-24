"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { parseStudentImportCsv } from "@/features/schools/students/import/parse-csv";
import { resolveImportAcademicYearName } from "@/features/schools/students/import/resolve-academic-year-name";
import { getFormDataUploadedFile } from "@/lib/form-data-file";
import { assertSchoolBulkManagement } from "@/features/schools/billing/plan-enforcement";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type SchoolStudentImportActionState = {
  error: string | null;
  success: string | null;
  batchId: string | null;
};

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function revalidateStudents(schoolId: string) {
  revalidatePath("/school/students");
  revalidatePath(`/school/students?school=${schoolId}`);
  revalidatePath("/school");
}

async function requireUser(schoolId: string) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/auth/sign-in?next=${encodeURIComponent(`/school/students?school=${schoolId}`)}`);
  }
  return { supabase, user };
}

async function loadSchoolAcademicYearNames(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  schoolId: string,
): Promise<{ ok: true; names: string[] } | { ok: false; error: string }> {
  const { data, error } = await supabase
    .from("school_academic_years")
    .select("name")
    .eq("school_id", schoolId)
    .in("status", ["planned", "active"])
    .order("starts_on", { ascending: false });

  if (error) {
    return {
      ok: false,
      error: error.message || "Could not load academic years.",
    };
  }

  return {
    ok: true,
    names: (data ?? []).map((row) => String(row.name ?? "")),
  };
}

function mapRowToRpcPayload(
  row: {
    rowNumber: number;
    studentNumber: string;
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    gender: string;
    academicYearName: string;
    gradeName: string;
    sectionName: string;
    guardianFirstName: string;
    guardianLastName: string;
    guardianRelationship: string;
    guardianPhone: string;
    guardianEmail: string;
    guardianIsPrimary: string;
  },
  schoolYearNames: string[],
) {
  const academicYear = row.academicYearName.trim();
  const className = row.gradeName.trim();
  return {
    row_number: row.rowNumber,
    student_number: row.studentNumber,
    first_name: row.firstName,
    last_name: row.lastName,
    date_of_birth: row.dateOfBirth || null,
    gender: row.gender || null,
    academic_year_name: academicYear ? resolveImportAcademicYearName(academicYear, schoolYearNames) || null : null,
    class_name: className || null,
    grade_name: className || null,
    section_name: row.sectionName.trim() || null,
    guardian_first_name: row.guardianFirstName || null,
    guardian_last_name: row.guardianLastName || null,
    guardian_relationship: row.guardianRelationship || null,
    guardian_phone: row.guardianPhone || null,
    guardian_email: row.guardianEmail || null,
    guardian_is_primary: row.guardianIsPrimary || null,
  };
}

export async function dryRunSchoolStudentImportAction(
  _prev: SchoolStudentImportActionState,
  formData: FormData,
): Promise<SchoolStudentImportActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  if (!isUuid(schoolId)) {
    return { error: "School is required.", success: null, batchId: null };
  }

  const file = getFormDataUploadedFile(formData, "file");
  if (!file || file.size === 0) {
    return {
      error: "Choose a CSV file to import.",
      success: null,
      batchId: null,
    };
  }

  const filename = file.name.trim() || "students.csv";
  if (!filename.toLowerCase().endsWith(".csv")) {
    return {
      error: "Upload a .csv file (Excel: File → Save As → CSV).",
      success: null,
      batchId: null,
    };
  }
  if (file.size > 1_000_000) {
    return {
      error: "CSV must be 1 MB or smaller.",
      success: null,
      batchId: null,
    };
  }

  const text = await file.text();
  const parsed = parseStudentImportCsv(text);
  if (!parsed.ok) {
    return { error: parsed.error, success: null, batchId: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "student.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null, batchId: null };
    }
    throw error;
  }

  const bulkGate = await assertSchoolBulkManagement(supabase, schoolId);
  if (!bulkGate.ok) {
    return { error: bulkGate.error, success: null, batchId: null };
  }

  const years = await loadSchoolAcademicYearNames(supabase, schoolId);
  if (!years.ok) {
    return { error: years.error, success: null, batchId: null };
  }

  const { data, error } = await supabase.rpc("create_school_student_import_dry_run", {
    p_school_id: schoolId,
    p_filename: filename.slice(0, 255),
    p_rows: parsed.rows.map((row) => mapRowToRpcPayload(row, years.names)),
  });

  if (error) {
    return {
      error: error.message || "Could not validate import.",
      success: null,
      batchId: null,
    };
  }

  const result = Array.isArray(data) ? data[0] : data;
  const batchId = result && typeof result === "object" && "batch_id" in result ? String((result as { batch_id: string }).batch_id) : null;

  revalidateStudents(schoolId);
  if (batchId) {
    redirect(`/school/students?school=${encodeURIComponent(schoolId)}&section=import&import=${encodeURIComponent(batchId)}`);
  }

  return {
    error: null,
    success: "Dry-run complete.",
    batchId,
  };
}

export async function commitSchoolStudentImportAction(
  _prev: SchoolStudentImportActionState,
  formData: FormData,
): Promise<SchoolStudentImportActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const batchId = String(formData.get("batch_id") ?? "").trim();
  if (!isUuid(schoolId) || !isUuid(batchId)) {
    return { error: "Import batch is required.", success: null, batchId: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "student.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null, batchId };
    }
    throw error;
  }

  const bulkGate = await assertSchoolBulkManagement(supabase, schoolId);
  if (!bulkGate.ok) {
    return { error: bulkGate.error, success: null, batchId };
  }

  const { data, error } = await supabase.rpc("commit_school_student_import_batch", { p_batch_id: batchId });
  if (error) {
    return {
      error: error.message || "Could not commit import.",
      success: null,
      batchId,
    };
  }

  const result = Array.isArray(data) ? data[0] : data;
  const imported =
    result && typeof result === "object" && "imported_count" in result ? Number((result as { imported_count: number }).imported_count) : 0;

  revalidateStudents(schoolId);
  return {
    error: null,
    success: `Imported ${imported} student${imported === 1 ? "" : "s"}.`,
    batchId,
  };
}

export async function deleteSchoolStudentImportRowAction(
  _prev: SchoolStudentImportActionState,
  formData: FormData,
): Promise<SchoolStudentImportActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const rowId = String(formData.get("row_id") ?? "").trim();
  if (!isUuid(schoolId) || !isUuid(rowId)) {
    return { error: "Row is required.", success: null, batchId: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "student.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null, batchId: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc("delete_school_student_import_row", {
    p_row_id: rowId,
  });
  if (error) {
    return {
      error: error.message || "Could not remove row.",
      success: null,
      batchId: String(formData.get("batch_id") ?? "") || null,
    };
  }

  revalidateStudents(schoolId);
  return {
    error: null,
    success: "Row removed.",
    batchId: String(formData.get("batch_id") ?? "") || null,
  };
}

export async function updateSchoolStudentImportRowAction(
  _prev: SchoolStudentImportActionState,
  formData: FormData,
): Promise<SchoolStudentImportActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const rowId = String(formData.get("row_id") ?? "").trim();
  const batchId = String(formData.get("batch_id") ?? "").trim();
  if (!isUuid(schoolId) || !isUuid(rowId)) {
    return { error: "Row is required.", success: null, batchId: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "student.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null, batchId };
    }
    throw error;
  }

  const years = await loadSchoolAcademicYearNames(supabase, schoolId);
  if (!years.ok) {
    return { error: years.error, success: null, batchId };
  }

  const academicYearRaw = String(formData.get("academic_year_name") ?? "");
  const payload = {
    student_number: String(formData.get("student_number") ?? ""),
    first_name: String(formData.get("first_name") ?? ""),
    last_name: String(formData.get("last_name") ?? ""),
    date_of_birth: String(formData.get("date_of_birth") ?? ""),
    gender: String(formData.get("gender") ?? ""),
    academic_year_name: academicYearRaw ? resolveImportAcademicYearName(academicYearRaw, years.names) : "",
    class_name: String(formData.get("class_name") ?? formData.get("grade_name") ?? ""),
    grade_name: String(formData.get("class_name") ?? formData.get("grade_name") ?? ""),
    section_name: String(formData.get("section_name") ?? ""),
    guardian_first_name: String(formData.get("guardian_first_name") ?? ""),
    guardian_last_name: String(formData.get("guardian_last_name") ?? ""),
    guardian_relationship: String(formData.get("guardian_relationship") ?? ""),
    guardian_phone: String(formData.get("guardian_phone") ?? ""),
    guardian_email: String(formData.get("guardian_email") ?? ""),
    guardian_is_primary: String(formData.get("guardian_is_primary") ?? ""),
  };

  const { error } = await supabase.rpc("update_school_student_import_row", {
    p_row_id: rowId,
    p_payload: payload,
  });
  if (error) {
    return {
      error: error.message || "Could not save row.",
      success: null,
      batchId,
    };
  }

  revalidateStudents(schoolId);
  return { error: null, success: "Row updated.", batchId };
}

export async function deleteSchoolStudentImportBatchAction(
  _prev: SchoolStudentImportActionState,
  formData: FormData,
): Promise<SchoolStudentImportActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const batchId = String(formData.get("batch_id") ?? "").trim();
  if (!isUuid(schoolId) || !isUuid(batchId)) {
    return { error: "Upload is required.", success: null, batchId: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "student.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null, batchId };
    }
    throw error;
  }

  const { error } = await supabase.rpc("delete_school_student_import_batch", {
    p_batch_id: batchId,
  });
  if (error) {
    return {
      error: error.message || "Could not remove upload.",
      success: null,
      batchId,
    };
  }

  revalidateStudents(schoolId);
  redirect(`/school/students?school=${encodeURIComponent(schoolId)}&section=import`);
}
