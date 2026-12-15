import {
  normalizeCsvHeader,
  splitCsvLine,
} from "@/features/schools/bulk-import/csv";

export type InventoryImportCsvRow = {
  rowNumber: number;
  name: string;
  category: string;
  quantity: string;
  reorderLevel: string;
  condition: string;
  unit: string;
  sku: string;
  location: string;
  notes: string;
};

export type ParseInventoryCsvResult =
  { ok: true; rows: InventoryImportCsvRow[] } | { ok: false; error: string };

const HEADER_ALIASES: Record<
  string,
  keyof Omit<InventoryImportCsvRow, "rowNumber">
> = {
  name: "name",
  item_name: "name",
  category: "category",
  quantity: "quantity",
  qty: "quantity",
  reorder_level: "reorderLevel",
  reorder: "reorderLevel",
  condition: "condition",
  unit: "unit",
  sku: "sku",
  location: "location",
  notes: "notes",
};

const REQUIRED_HEADERS = [
  "name",
  "category",
  "quantity",
  "reorderLevel",
  "condition",
  "unit",
] as const;

export function parseInventoryImportCsv(text: string): ParseInventoryCsvResult {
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
    keyof Omit<InventoryImportCsvRow, "rowNumber"> | null
  > = headerCells.map(
    (cell) => HEADER_ALIASES[normalizeCsvHeader(cell)] ?? null,
  );

  for (const required of REQUIRED_HEADERS) {
    if (!columnMap.includes(required)) {
      return {
        ok: false,
        error:
          "CSV header must include name, category, quantity, reorder_level, condition, and unit.",
      };
    }
  }

  if (lines.length - 1 > 200) {
    return { ok: false, error: "Import is limited to 200 data rows." };
  }

  const rows: InventoryImportCsvRow[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cells = splitCsvLine(lines[i] ?? "");
    const row: InventoryImportCsvRow = {
      rowNumber: i + 1,
      name: "",
      category: "",
      quantity: "",
      reorderLevel: "",
      condition: "",
      unit: "",
      sku: "",
      location: "",
      notes: "",
    };
    columnMap.forEach((field, index) => {
      if (!field) return;
      row[field] = cells[index] ?? "";
    });
    rows.push(row);
  }

  return { ok: true, rows };
}
