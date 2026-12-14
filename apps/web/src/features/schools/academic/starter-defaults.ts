/** Defaults for one-click academic starter (Pakistan-style Apr–Mar session). */
export function defaultAcademicYearBounds(now: Date = new Date()): {
  name: string;
  startsOn: string;
  endsOn: string;
} {
  const month = now.getUTCMonth() + 1;
  const calendarYear = now.getUTCFullYear();
  const startYear = month >= 4 ? calendarYear : calendarYear - 1;
  const endYear = startYear + 1;
  const name = `${startYear}-${String(endYear).slice(-2)}`;
  const startsOn = `${startYear}-04-01`;
  const endsOn = `${endYear}-03-31`;
  return { name, startsOn, endsOn };
}

export type LahoreStandardGrade = {
  name: string;
  code: string;
  sortOrder: number;
};

/** One section per grade by default — no students until you enrol them. */
export const LAHORE_STANDARD_DEFAULT_SECTION = "A";

/**
 * Common Lahore / Punjab school ladder (Playgroup through Class 10).
 * Matric years 9–10; extend with Class 11–12 manually if needed.
 */
export const LAHORE_STANDARD_GRADES: readonly LahoreStandardGrade[] = [
  { name: "Playgroup", code: "PG", sortOrder: 1 },
  { name: "Nursery", code: "NUR", sortOrder: 2 },
  { name: "Kindergarten", code: "KG", sortOrder: 3 },
  { name: "Class 1", code: "1", sortOrder: 4 },
  { name: "Class 2", code: "2", sortOrder: 5 },
  { name: "Class 3", code: "3", sortOrder: 6 },
  { name: "Class 4", code: "4", sortOrder: 7 },
  { name: "Class 5", code: "5", sortOrder: 8 },
  { name: "Class 6", code: "6", sortOrder: 9 },
  { name: "Class 7", code: "7", sortOrder: 10 },
  { name: "Class 8", code: "8", sortOrder: 11 },
  { name: "Class 9", code: "9", sortOrder: 12 },
  { name: "Class 10", code: "10", sortOrder: 13 },
] as const;

type GradeLike = { id: string; name: string; status: string };
type SectionLike = { gradeId: string; name: string; status: string };

export function isLahoreStandardStructureComplete(
  grades: readonly GradeLike[],
  sections: readonly SectionLike[],
): boolean {
  const activeGrades = grades.filter((g) => g.status === "active");
  const activeSections = sections.filter((s) => s.status === "active");

  return LAHORE_STANDARD_GRADES.every((def) => {
    const grade = activeGrades.find((g) => g.name === def.name);
    if (!grade) return false;
    return activeSections.some(
      (s) =>
        s.gradeId === grade.id && s.name === LAHORE_STANDARD_DEFAULT_SECTION,
    );
  });
}
