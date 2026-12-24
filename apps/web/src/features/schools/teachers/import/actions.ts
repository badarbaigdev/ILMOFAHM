"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import type { SimpleCsvImportActionState } from "@/features/schools/bulk-import/simple-csv-import-panel";
import { readCsvFromFormData } from "@/features/schools/bulk-import/read-csv-file";
import { parseTeacherImportCsv } from "@/features/schools/teachers/import/parse-csv";
import { validateTeacherInput } from "@/features/schools/teachers/validate";
import { assertSchoolBulkManagement, assertSchoolCanAddTeacher } from "@/features/schools/billing/plan-enforcement";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function revalidateTeachers(schoolId: string) {
  revalidatePath("/school/teachers");
  revalidatePath(`/school/teachers?school=${schoolId}`);
  revalidatePath("/school");
}

async function requireUser(schoolId: string) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/auth/sign-in?next=${encodeURIComponent(`/school/teachers?school=${schoolId}`)}`);
  }
  return { supabase, user };
}

const emptyState: SimpleCsvImportActionState = {
  error: null,
  success: null,
  importedCount: 0,
  failedRows: [],
};

export async function importSchoolTeachersCsvAction(_prev: SimpleCsvImportActionState, formData: FormData): Promise<SimpleCsvImportActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  if (!isUuid(schoolId)) {
    return { ...emptyState, error: "School is required." };
  }

  const fileRead = await readCsvFromFormData(formData);
  if (!fileRead.ok) {
    return { ...emptyState, error: fileRead.error };
  }

  const parsed = parseTeacherImportCsv(fileRead.text);
  if (!parsed.ok) {
    return { ...emptyState, error: parsed.error };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "teacher.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { ...emptyState, error: error.message };
    }
    throw error;
  }

  const bulkGate = await assertSchoolBulkManagement(supabase, schoolId);
  if (!bulkGate.ok) {
    return { ...emptyState, error: bulkGate.error };
  }

  let importedCount = 0;
  const failedRows: SimpleCsvImportActionState["failedRows"] = [];

  for (const row of parsed.rows) {
    const validated = validateTeacherInput({
      staffNumber: row.staffNumber,
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      phone: row.phone,
      primarySubject: row.primarySubject,
    });
    if (!validated.ok) {
      failedRows.push({ rowNumber: row.rowNumber, message: validated.error });
      continue;
    }

    const teacherGate = await assertSchoolCanAddTeacher(supabase, schoolId);
    if (!teacherGate.ok) {
      failedRows.push({ rowNumber: row.rowNumber, message: teacherGate.error });
      continue;
    }

    const { error } = await supabase.rpc("create_school_teacher", {
      p_school_id: schoolId,
      p_staff_number: validated.value.staffNumber,
      p_first_name: validated.value.firstName,
      p_last_name: validated.value.lastName,
      p_email: validated.value.email,
      p_phone: validated.value.phone,
      p_primary_subject: validated.value.primarySubject,
    });

    if (error) {
      failedRows.push({
        rowNumber: row.rowNumber,
        message: mapTeacherRpcError(error.message),
      });
      continue;
    }

    importedCount += 1;
  }

  if (importedCount > 0) {
    revalidateTeachers(schoolId);
  }

  if (importedCount === 0 && failedRows.length === 0) {
    return { ...emptyState, error: "No rows to import." };
  }

  const success =
    importedCount > 0
      ? `Imported ${importedCount} teacher${importedCount === 1 ? "" : "s"}.` +
        (failedRows.length > 0 ? ` ${failedRows.length} row${failedRows.length === 1 ? "" : "s"} could not be imported.` : "")
      : null;

  return {
    error: importedCount === 0 ? "No teachers were imported. Fix the issues below and try again." : null,
    success,
    importedCount,
    failedRows,
  };
}

function mapTeacherRpcError(message: string): string {
  if (message.includes("school_teachers_school_staff_number_key")) {
    return "Staff number already exists for this school.";
  }
  if (message.includes("Not authorized")) {
    return "Not allowed to add teachers.";
  }
  return "Could not add this teacher.";
}
