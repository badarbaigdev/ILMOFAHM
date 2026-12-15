"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  authorizeSchool,
  isSchoolAuthorizationError,
} from "@/features/schools/authorization";
import { readCsvFromFormData } from "@/features/schools/bulk-import/read-csv-file";
import type { SimpleCsvImportActionState } from "@/features/schools/bulk-import/simple-csv-import-panel";
import { parseInventoryImportCsv } from "@/features/schools/inventory/import/parse-csv";
import { validateInventoryItemInput } from "@/features/schools/inventory/validate";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function revalidateInventory(schoolId: string) {
  revalidatePath("/school/inventory");
  revalidatePath(`/school/inventory?school=${schoolId}`);
  revalidatePath("/school");
}

async function requireUser(schoolId: string) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(
      `/auth/sign-in?next=${encodeURIComponent(`/school/inventory?school=${schoolId}`)}`,
    );
  }
  return { supabase, user };
}

const emptyState: SimpleCsvImportActionState = {
  error: null,
  success: null,
  importedCount: 0,
  failedRows: [],
};

export async function importSchoolInventoryCsvAction(
  _prev: SimpleCsvImportActionState,
  formData: FormData,
): Promise<SimpleCsvImportActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  if (!isUuid(schoolId)) {
    return { ...emptyState, error: "School is required." };
  }

  const fileRead = await readCsvFromFormData(formData);
  if (!fileRead.ok) {
    return { ...emptyState, error: fileRead.error };
  }

  const parsed = parseInventoryImportCsv(fileRead.text);
  if (!parsed.ok) {
    return { ...emptyState, error: parsed.error };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "inventory.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { ...emptyState, error: error.message };
    }
    throw error;
  }

  let importedCount = 0;
  const failedRows: SimpleCsvImportActionState["failedRows"] = [];

  for (const row of parsed.rows) {
    const validated = validateInventoryItemInput({
      name: row.name,
      category: row.category,
      quantity: row.quantity,
      reorderLevel: row.reorderLevel,
      condition: row.condition,
      unit: row.unit,
      sku: row.sku,
      location: row.location,
      notes: row.notes,
      requireQuantity: true,
    });
    if (!validated.ok) {
      failedRows.push({ rowNumber: row.rowNumber, message: validated.error });
      continue;
    }

    const { error } = await supabase.rpc("create_school_inventory_item", {
      p_school_id: schoolId,
      p_name: validated.value.name,
      p_category: validated.value.category,
      p_quantity: validated.value.quantity,
      p_reorder_level: validated.value.reorderLevel,
      p_condition: validated.value.condition,
      p_unit: validated.value.unit,
      p_sku: validated.value.sku,
      p_location: validated.value.location,
      p_notes: validated.value.notes,
    });

    if (error) {
      failedRows.push({
        rowNumber: row.rowNumber,
        message: "Could not add this inventory item.",
      });
      continue;
    }

    importedCount += 1;
  }

  if (importedCount > 0) {
    revalidateInventory(schoolId);
  }

  if (importedCount === 0 && failedRows.length === 0) {
    return { ...emptyState, error: "No rows to import." };
  }

  const success =
    importedCount > 0
      ? `Imported ${importedCount} item${importedCount === 1 ? "" : "s"}.` +
        (failedRows.length > 0
          ? ` ${failedRows.length} row${failedRows.length === 1 ? "" : "s"} could not be imported.`
          : "")
      : null;

  return {
    error:
      importedCount === 0
        ? "No inventory items were imported. Fix the issues below and try again."
        : null,
    success,
    importedCount,
    failedRows,
  };
}
