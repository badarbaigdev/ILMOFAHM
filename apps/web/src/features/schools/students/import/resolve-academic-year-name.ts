/** Normalize academic year labels from CSV (unicode dashes, stray spaces). */
export function normalizeAcademicYearImportValue(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  return trimmed.replace(/[\u2010-\u2015\u2212]/g, "-");
}

/**
 * Excel often turns values like 2026-27 into plain 2026 when saving CSV.
 * When the school has exactly one year that starts with that prefix, use it.
 */
export function resolveImportAcademicYearName(
  raw: string,
  schoolYearNames: readonly string[],
): string {
  const trimmed = normalizeAcademicYearImportValue(raw);
  if (!trimmed) return trimmed;

  const known = schoolYearNames.map((name) => name.trim()).filter(Boolean);
  const exact = known.find(
    (name) => name.toLowerCase() === trimmed.toLowerCase(),
  );
  if (exact) return exact;

  if (!/^\d{4}$/.test(trimmed)) {
    return trimmed;
  }

  const prefixMatches = known.filter(
    (name) =>
      name.startsWith(`${trimmed}-`) ||
      name.startsWith(`${trimmed}/`) ||
      name === trimmed,
  );
  if (prefixMatches.length === 1) {
    return prefixMatches[0]!;
  }

  return trimmed;
}
