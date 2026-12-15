import {
  normalizeCsvHeader,
  splitCsvLine,
} from "@/features/schools/bulk-import/csv";

export type StaffInviteImportCsvRow = {
  rowNumber: number;
  email: string;
  role: string;
};

export type ParseStaffInviteCsvResult =
  { ok: true; rows: StaffInviteImportCsvRow[] } | { ok: false; error: string };

const HEADER_ALIASES: Record<
  string,
  keyof Omit<StaffInviteImportCsvRow, "rowNumber">
> = {
  email: "email",
  role: "role",
};

const REQUIRED_HEADERS = ["email", "role"] as const;

export function parseStaffInviteImportCsv(
  text: string,
): ParseStaffInviteCsvResult {
  const normalized = text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");
  const lines = normalized
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    return {
      ok: false,
      error: "CSV needs a header row and at least one data row.",
    };
  }

  const headerCells = splitCsvLine(lines[0] ?? "");
  const columnMap: Array<
    keyof Omit<StaffInviteImportCsvRow, "rowNumber"> | null
  > = headerCells.map(
    (cell) => HEADER_ALIASES[normalizeCsvHeader(cell)] ?? null,
  );

  for (const required of REQUIRED_HEADERS) {
    if (!columnMap.includes(required)) {
      return {
        ok: false,
        error: "CSV header must include email and role.",
      };
    }
  }

  if (lines.length - 1 > 100) {
    return { ok: false, error: "Import is limited to 100 invitation rows." };
  }

  const rows: StaffInviteImportCsvRow[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cells = splitCsvLine(lines[i] ?? "");
    const row: StaffInviteImportCsvRow = {
      rowNumber: i + 1,
      email: "",
      role: "",
    };
    columnMap.forEach((field, index) => {
      if (!field) return;
      row[field] = cells[index] ?? "";
    });
    rows.push(row);
  }

  return { ok: true, rows };
}
