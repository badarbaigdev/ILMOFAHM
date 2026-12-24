"use server";

import { redirect } from "next/navigation";

import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import type { SimpleCsvImportActionState } from "@/features/schools/bulk-import/simple-csv-import-panel";
import { readCsvFromFormData } from "@/features/schools/bulk-import/read-csv-file";
import { assertSchoolBulkManagement, assertSchoolCanAddTeacher } from "@/features/schools/billing/plan-enforcement";
import { revalidateSchoolStaffPaths } from "@/features/schools/members/revalidate-staff-paths";
import { parseTeacherImportCsv } from "@/features/schools/teachers/import/parse-csv";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function revalidateTeachers(schoolId: string) {
  revalidateSchoolStaffPaths(schoolId);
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

function mapInviteRpcError(error: { message?: string; code?: string }): string {
  if (error.code === "23505" || error.message?.includes("school_invitations_pending_email_unique")) {
    return "A pending invitation already exists for that email.";
  }
  if (error.message?.includes("Not authorized")) {
    return "Not allowed to invite teachers.";
  }
  return "Could not create this invitation.";
}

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
    await authorizeSchool(supabase, user.id, schoolId, "membership.invite");
  } catch (error) {
    if (!isSchoolAuthorizationError(error)) {
      throw error;
    }
    try {
      await authorizeSchool(supabase, user.id, schoolId, "teacher.manage");
    } catch (inner) {
      if (isSchoolAuthorizationError(inner)) {
        return { ...emptyState, error: inner.message };
      }
      throw inner;
    }
  }

  const bulkGate = await assertSchoolBulkManagement(supabase, schoolId);
  if (!bulkGate.ok) {
    return { ...emptyState, error: bulkGate.error };
  }

  let importedCount = 0;
  const failedRows: SimpleCsvImportActionState["failedRows"] = [];

  for (const row of parsed.rows) {
    const email = row.email?.trim().toLowerCase() ?? "";
    if (!email.includes("@")) {
      failedRows.push({
        rowNumber: row.rowNumber,
        message: "Email is required — each row creates a pending teacher invite, not a directory profile.",
      });
      continue;
    }

    const teacherGate = await assertSchoolCanAddTeacher(supabase, schoolId);
    if (!teacherGate.ok) {
      failedRows.push({ rowNumber: row.rowNumber, message: teacherGate.error });
      continue;
    }

    const { error } = await supabase.rpc("create_school_invitation", {
      p_school_id: schoolId,
      p_email: email,
      p_role: "teacher",
      p_expires_in_hours: 168,
    });

    if (error) {
      failedRows.push({
        rowNumber: row.rowNumber,
        message: mapInviteRpcError(error),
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
      ? `Created ${importedCount} pending teacher invite${importedCount === 1 ? "" : "s"}. Share each link from the table below.` +
        (failedRows.length > 0 ? ` ${failedRows.length} row${failedRows.length === 1 ? "" : "s"} could not be imported.` : "")
      : null;

  return {
    error: importedCount === 0 ? "No teacher invites were created. Fix the issues below and try again." : null,
    success,
    importedCount,
    failedRows,
  };
}
