const DEFAULT_PREFIX = "STU-";

/**
 * Suggests the next student admission number for a school from existing numbers.
 * Prefers incrementing STU-#### style values; falls back to count-based sequence.
 */
export function suggestNextSchoolStudentNumber(existingNumbers: readonly string[], prefix = DEFAULT_PREFIX): string {
  let maxNumeric = 0;
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`^${escaped}(\\d+)$`, "i");

  for (const raw of existingNumbers) {
    const n = raw.trim();
    const match = re.exec(n);
    if (match) {
      const value = Number.parseInt(match[1] ?? "", 10);
      if (Number.isFinite(value)) {
        maxNumeric = Math.max(maxNumeric, value);
      }
    }
  }

  const next = maxNumeric > 0 ? maxNumeric + 1 : 1;
  const width = Math.max(4, String(next).length);
  return `${prefix}${String(next).padStart(width, "0")}`;
}
