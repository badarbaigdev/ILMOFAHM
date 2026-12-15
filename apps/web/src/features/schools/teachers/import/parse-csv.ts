import {
  normalizeCsvHeader,
  splitCsvLine,
} from "@/features/schools/bulk-import/csv";

export type TeacherImportCsvRow = {
  rowNumber: number;
  staffNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  primarySubject: string;
};

export type ParseTeacherCsvResult =
  { ok: true; rows: TeacherImportCsvRow[] } | { ok: false; error: string };

const HEADER_ALIASES: Record<
  string,
  keyof Omit<TeacherImportCsvRow, "rowNumber">
> = {
  staff_number: "staffNumber",
  staffnumber: "staffNumber",
  first_name: "firstName",
  firstname: "firstName",
  last_name: "lastName",
  lastname: "lastName",
  email: "email",
  phone: "phone",
  primary_subject: "primarySubject",
  primarysubject: "primarySubject",
  subject: "primarySubject",
};

const REQUIRED_HEADERS = ["staffNumber", "firstName", "lastName"] as const;

export function parseTeacherImportCsv(text: string): ParseTeacherCsvResult {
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
  const columnMap: Array<keyof Omit<TeacherImportCsvRow, "rowNumber"> | null> =
    headerCells.map((cell) => HEADER_ALIASES[normalizeCsvHeader(cell)] ?? null);

  for (const required of REQUIRED_HEADERS) {
    if (!columnMap.includes(required)) {
      return {
        ok: false,
        error:
          "CSV header must include staff_number, first_name, and last_name.",
      };
    }
  }

  if (lines.length - 1 > 200) {
    return { ok: false, error: "Import is limited to 200 data rows." };
  }

  const rows: TeacherImportCsvRow[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cells = splitCsvLine(lines[i] ?? "");
    const row: TeacherImportCsvRow = {
      rowNumber: i + 1,
      staffNumber: "",
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      primarySubject: "",
    };
    columnMap.forEach((field, index) => {
      if (!field) return;
      row[field] = cells[index] ?? "";
    });
    rows.push(row);
  }

  return { ok: true, rows };
}
