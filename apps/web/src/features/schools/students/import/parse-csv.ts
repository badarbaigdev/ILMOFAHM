import {
  normalizeCsvHeader,
  splitCsvLine,
} from "@/features/schools/bulk-import/csv";
import { normalizeAcademicYearImportValue } from "@/features/schools/students/import/resolve-academic-year-name";
import { getBulkImportTemplate } from "@/features/schools/bulk-import/templates";

export { splitCsvLine };

export type StudentImportCsvRow = {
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
};

export type ParseCsvResult =
  { ok: true; rows: StudentImportCsvRow[] } | { ok: false; error: string };

const HEADER_ALIASES: Record<
  string,
  keyof Omit<StudentImportCsvRow, "rowNumber">
> = {
  student_number: "studentNumber",
  studentnumber: "studentNumber",
  first_name: "firstName",
  firstname: "firstName",
  last_name: "lastName",
  lastname: "lastName",
  date_of_birth: "dateOfBirth",
  dateofbirth: "dateOfBirth",
  dob: "dateOfBirth",
  gender: "gender",
  academic_year_name: "academicYearName",
  academic_year: "academicYearName",
  academicyear: "academicYearName",
  grade_name: "gradeName",
  grade: "gradeName",
  section_name: "sectionName",
  section: "sectionName",
  guardian_first_name: "guardianFirstName",
  guardian_firstname: "guardianFirstName",
  guardian_last_name: "guardianLastName",
  guardian_lastname: "guardianLastName",
  guardian_relationship: "guardianRelationship",
  guardian_relation: "guardianRelationship",
  guardian_phone: "guardianPhone",
  guardian_mobile: "guardianPhone",
  parent_phone: "guardianPhone",
  guardian_email: "guardianEmail",
  parent_email: "guardianEmail",
  guardian_is_primary: "guardianIsPrimary",
  primary_guardian: "guardianIsPrimary",
};

const REQUIRED_HEADERS = ["studentNumber", "firstName", "lastName"] as const;

export function parseStudentImportCsv(text: string): ParseCsvResult {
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
  const columnMap: Array<keyof Omit<StudentImportCsvRow, "rowNumber"> | null> =
    headerCells.map((cell) => {
      const alias = HEADER_ALIASES[normalizeCsvHeader(cell)];
      return alias ?? null;
    });

  for (const required of REQUIRED_HEADERS) {
    if (!columnMap.includes(required)) {
      return {
        ok: false,
        error:
          "CSV header must include student_number, first_name, and last_name.",
      };
    }
  }

  if (lines.length - 1 > 500) {
    return { ok: false, error: "Import is limited to 500 data rows." };
  }

  const rows: StudentImportCsvRow[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cells = splitCsvLine(lines[i] ?? "");
    const row: StudentImportCsvRow = {
      rowNumber: i,
      studentNumber: "",
      firstName: "",
      lastName: "",
      dateOfBirth: "",
      gender: "",
      academicYearName: "",
      gradeName: "",
      sectionName: "",
      guardianFirstName: "",
      guardianLastName: "",
      guardianRelationship: "",
      guardianPhone: "",
      guardianEmail: "",
      guardianIsPrimary: "",
    };
    columnMap.forEach((field, index) => {
      if (!field) return;
      const cell = cells[index] ?? "";
      row[field] =
        field === "academicYearName"
          ? normalizeAcademicYearImportValue(cell)
          : cell;
    });
    rows.push(row);
  }

  return { ok: true, rows };
}

export const STUDENT_IMPORT_TEMPLATE_CSV =
  getBulkImportTemplate("students").csv;
