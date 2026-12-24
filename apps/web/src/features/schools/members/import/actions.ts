"use server";

import { redirect } from "next/navigation";

import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { ensureProfileForUser } from "@/features/auth/ensure-profile";
import { readCsvFromFormData } from "@/features/schools/bulk-import/read-csv-file";
import type { SimpleCsvImportActionState } from "@/features/schools/bulk-import/simple-csv-import-panel";
import { parseStaffInviteImportCsv } from "@/features/schools/members/import/parse-csv";
import { isSchoolInviteRole } from "@/features/schools/permissions";
import { assertSchoolBulkManagement, assertSchoolCanAddAccountant, assertSchoolCanAddTeacher } from "@/features/schools/billing/plan-enforcement";
import { revalidateSchoolStaffPaths } from "@/features/schools/members/revalidate-staff-paths";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function revalidateMembers(schoolId: string) {
  revalidateSchoolStaffPaths(schoolId);
}

async function requireUser(schoolId: string) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/auth/sign-in?next=${encodeURIComponent(`/school/members?school=${schoolId}`)}`);
  }
  return { supabase, user };
}

const emptyState: SimpleCsvImportActionState = {
  error: null,
  success: null,
  importedCount: 0,
  failedRows: [],
};

export async function importSchoolStaffInvitesCsvAction(_prev: SimpleCsvImportActionState, formData: FormData): Promise<SimpleCsvImportActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  if (!isUuid(schoolId)) {
    return { ...emptyState, error: "School is required." };
  }

  const fileRead = await readCsvFromFormData(formData);
  if (!fileRead.ok) {
    return { ...emptyState, error: fileRead.error };
  }

  const parsed = parseStaffInviteImportCsv(fileRead.text);
  if (!parsed.ok) {
    return { ...emptyState, error: parsed.error };
  }

  const { supabase, user } = await requireUser(schoolId);
  const profile = await ensureProfileForUser(supabase, user);
  if (!profile.ok) {
    return { ...emptyState, error: profile.message };
  }

  try {
    await authorizeSchool(supabase, user.id, schoolId, "membership.invite");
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
    const email = row.email.trim().toLowerCase();
    const role = row.role.trim().toLowerCase();

    if (!email.includes("@")) {
      failedRows.push({
        rowNumber: row.rowNumber,
        message: "Enter a valid email address.",
      });
      continue;
    }
    if (!isSchoolInviteRole(role)) {
      failedRows.push({
        rowNumber: row.rowNumber,
        message: "Role must be admin, teacher, accountant, or staff.",
      });
      continue;
    }

    if (role === "accountant") {
      const accountantGate = await assertSchoolCanAddAccountant(supabase, schoolId);
      if (!accountantGate.ok) {
        failedRows.push({ rowNumber: row.rowNumber, message: accountantGate.error });
        continue;
      }
    }
    if (role === "teacher") {
      const teacherGate = await assertSchoolCanAddTeacher(supabase, schoolId);
      if (!teacherGate.ok) {
        failedRows.push({ rowNumber: row.rowNumber, message: teacherGate.error });
        continue;
      }
    }

    const { error } = await supabase.rpc("create_school_invitation", {
      p_school_id: schoolId,
      p_email: email,
      p_role: role,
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
    revalidateMembers(schoolId);
  }

  if (importedCount === 0 && failedRows.length === 0) {
    return { ...emptyState, error: "No rows to import." };
  }

  const success =
    importedCount > 0
      ? `Created ${importedCount} invitation${importedCount === 1 ? "" : "s"}. Open Pending invitations to copy invite links.` +
        (failedRows.length > 0 ? ` ${failedRows.length} row${failedRows.length === 1 ? "" : "s"} failed.` : "")
      : null;

  return {
    error: importedCount === 0 ? "No invitations were created. Fix the issues below and try again." : null,
    success,
    importedCount,
    failedRows,
  };
}

function mapInviteRpcError(error: { message?: string; code?: string }): string {
  if (error.message?.includes("Not authorized")) {
    return "Not allowed to invite people.";
  }
  if (error.code === "23505" || error.message?.includes("school_invitations_pending_email_unique")) {
    return "A pending invitation already exists for that email.";
  }
  return "Could not create invitation.";
}
