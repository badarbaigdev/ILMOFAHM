import { getFormDataUploadedFile } from "@/lib/form-data-file";

export type ReadCsvFileResult =
  { ok: true; filename: string; text: string } | { ok: false; error: string };

export async function readCsvFromFormData(
  formData: FormData,
  options: { maxBytes?: number; fieldName?: string } = {},
): Promise<ReadCsvFileResult> {
  const fieldName = options.fieldName ?? "file";
  const maxBytes = options.maxBytes ?? 1_000_000;

  const file = getFormDataUploadedFile(formData, fieldName);
  if (!file || file.size === 0) {
    return { ok: false, error: "Choose a CSV file to import." };
  }

  const filename = file.name.trim() || "import.csv";
  if (!filename.toLowerCase().endsWith(".csv")) {
    return {
      ok: false,
      error: "Upload a .csv file (Excel: File → Save As → CSV UTF-8).",
    };
  }
  if (file.size > maxBytes) {
    return {
      ok: false,
      error: `CSV must be ${Math.round(maxBytes / 1024)} KB or smaller.`,
    };
  }

  const text = await file.text();
  return { ok: true, filename, text };
}
