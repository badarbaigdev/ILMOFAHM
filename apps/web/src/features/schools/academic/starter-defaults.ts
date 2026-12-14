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

export const STARTER_GRADE_NAME = "Grade 1";
export const STARTER_SECTION_NAME = "A";
