/** RFC4180-ish CSV split that supports quoted commas and "" escapes. */
export function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      cells.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current);
  return cells.map((c) => c.trim());
}

export function normalizeCsvHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

export type CsvTable = {
  headers: string[];
  rows: string[][];
};

export function parseCsvTable(
  text: string,
): { ok: true; table: CsvTable } | { ok: false; error: string } {
  const normalized = text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");
  const lines = normalized
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  if (lines.length < 1) {
    return { ok: false, error: "CSV is empty." };
  }

  const headers = splitCsvLine(lines[0] ?? "");
  const rows: string[][] = [];
  for (let i = 1; i < lines.length; i += 1) {
    rows.push(splitCsvLine(lines[i] ?? ""));
  }

  return { ok: true, table: { headers, rows } };
}
