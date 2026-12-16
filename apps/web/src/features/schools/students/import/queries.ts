import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

export type SchoolStudentImportBatchRow = {
  id: string;
  schoolId: string;
  filename: string;
  status: string;
  rowCount: number;
  validCount: number;
  errorCount: number;
  duplicateCount: number;
  importedCount: number;
  skippedCount: number;
  createdAt: string;
  committedAt: string | null;
};

export type SchoolStudentImportRow = {
  id: string;
  batchId: string;
  rowNumber: number;
  studentNumber: string | null;
  firstName: string | null;
  lastName: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  academicYearName: string | null;
  gradeName: string | null;
  sectionName: string | null;
  guardianFirstName: string | null;
  guardianLastName: string | null;
  guardianRelationship: string | null;
  guardianPhone: string | null;
  guardianEmail: string | null;
  guardianIsPrimary: boolean;
  guardianLabel: string | null;
  validationStatus: string;
  errorMessage: string | null;
};

export async function listSchoolStudentImportBatches(
  supabase: SupabaseClient,
  schoolId: string,
  limit = 10,
): Promise<SchoolStudentImportBatchRow[]> {
  const { data, error } = await supabase
    .from("school_student_import_batches")
    .select(
      "id, school_id, filename, status, row_count, valid_count, error_count, duplicate_count, imported_count, skipped_count, created_at, committed_at",
    )
    .eq("school_id", schoolId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error("Could not load import batches.");
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    schoolId: row.school_id,
    filename: row.filename,
    status: row.status,
    rowCount: row.row_count,
    validCount: row.valid_count,
    errorCount: row.error_count,
    duplicateCount: row.duplicate_count,
    importedCount: row.imported_count,
    skippedCount: row.skipped_count,
    createdAt: row.created_at,
    committedAt: row.committed_at,
  }));
}

const IMPORT_ROW_SELECT_BASE =
  "id, batch_id, row_number, student_number, first_name, last_name, date_of_birth, gender, academic_year_name, grade_name, section_name, validation_status, error_message";

const IMPORT_ROW_SELECT_WITH_GUARDIAN = `${IMPORT_ROW_SELECT_BASE}, guardian_first_name, guardian_last_name, guardian_phone, guardian_email, guardian_relationship, guardian_is_primary`;

type ImportRowDb = {
  id: string;
  batch_id: string;
  row_number: number;
  student_number: string | null;
  first_name: string | null;
  last_name: string | null;
  date_of_birth: string | null;
  gender: string | null;
  academic_year_name: string | null;
  grade_name: string | null;
  section_name: string | null;
  guardian_first_name?: string | null;
  guardian_last_name?: string | null;
  guardian_phone?: string | null;
  guardian_email?: string | null;
  guardian_relationship?: string | null;
  guardian_is_primary?: boolean | null;
  validation_status: string;
  error_message: string | null;
};

function isMissingGuardianColumnError(error: {
  code?: string;
  message?: string;
}): boolean {
  return (
    error.code === "42703" ||
    (error.message?.includes("guardian_") ?? false) ||
    (error.message?.includes("schema cache") ?? false)
  );
}

export async function listSchoolStudentImportRows(
  supabase: SupabaseClient,
  batchId: string,
): Promise<SchoolStudentImportRow[]> {
  let data: ImportRowDb[] | null = null;
  let error: { code?: string; message?: string } | null = null;

  const withGuardian = await supabase
    .from("school_student_import_rows")
    .select(IMPORT_ROW_SELECT_WITH_GUARDIAN)
    .eq("batch_id", batchId)
    .order("row_number", { ascending: true });

  data = withGuardian.data as ImportRowDb[] | null;
  error = withGuardian.error;

  if (error && isMissingGuardianColumnError(error)) {
    const fallback = await supabase
      .from("school_student_import_rows")
      .select(IMPORT_ROW_SELECT_BASE)
      .eq("batch_id", batchId)
      .order("row_number", { ascending: true });
    data = fallback.data as ImportRowDb[] | null;
    error = fallback.error;
  }

  if (error) {
    throw new Error("Could not load import rows.");
  }

  return (data ?? []).map((row) => {
    const guardianName = [row.guardian_first_name, row.guardian_last_name]
      .filter(Boolean)
      .join(" ")
      .trim();
    const guardianContact = row.guardian_phone ?? row.guardian_email ?? null;
    const guardianLabel =
      guardianName || guardianContact
        ? [guardianName ? `Guardian: ${guardianName}` : null, guardianContact]
            .filter(Boolean)
            .join(" · ")
        : null;

    return {
      id: row.id,
      batchId: row.batch_id,
      rowNumber: row.row_number,
      studentNumber: row.student_number,
      firstName: row.first_name,
      lastName: row.last_name,
      dateOfBirth: row.date_of_birth,
      gender: row.gender,
      academicYearName: row.academic_year_name,
      gradeName: row.grade_name,
      sectionName: row.section_name,
      guardianFirstName: row.guardian_first_name ?? null,
      guardianLastName: row.guardian_last_name ?? null,
      guardianRelationship: row.guardian_relationship ?? null,
      guardianPhone: row.guardian_phone ?? null,
      guardianEmail: row.guardian_email ?? null,
      guardianIsPrimary: row.guardian_is_primary ?? false,
      guardianLabel,
      validationStatus: row.validation_status,
      errorMessage: row.error_message,
    };
  });
}
