import Link from "next/link";

import { SchoolAcademicStarterButton } from "@/features/schools/academic/academic-starter-button";

export function SchoolGettingStartedBanner({
  schoolId,
  hasAcademicYear,
  hasGrade,
  hasSection = true,
  showQuickSetup = true,
}: {
  schoolId: string;
  hasAcademicYear: boolean;
  hasGrade: boolean;
  hasSection?: boolean;
  showQuickSetup?: boolean;
}) {
  if (hasAcademicYear && hasGrade && hasSection) {
    return null;
  }

  const q = `school=${encodeURIComponent(schoolId)}`;

  return (
    <section
      aria-labelledby="getting-started-heading"
      className="mb-6 rounded-lg border border-teal/30 bg-teal/5 px-4 py-4"
    >
      <h2
        id="getting-started-heading"
        className="text-sm font-semibold text-ink"
      >
        Getting started
      </h2>
      <p className="mt-1 text-sm text-muted">
        Set up academic structure before adding students, teachers, and
        attendance.
      </p>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-ink">
        <li>
          {hasAcademicYear ? (
            <span className="text-teal">Academic year — done</span>
          ) : (
            <>
              Create an academic year in{" "}
              <Link
                href={`/school/academic?${q}&section=years`}
                className="font-medium underline-offset-2 hover:underline"
              >
                Classes → Years
              </Link>
              .
            </>
          )}
        </li>
        <li>
          {hasGrade && hasSection ? (
            <span className="text-teal">Grades / sections — done</span>
          ) : (
            <>
              Add grades and sections in{" "}
              <Link
                href={`/school/academic?${q}&section=grades`}
                className="font-medium underline-offset-2 hover:underline"
              >
                Classes → Grades
              </Link>{" "}
              (or use the quick setup below for Playgroup through Class 10).
            </>
          )}
        </li>
        <li>
          Then add{" "}
          <Link
            href={`/school/students?${q}`}
            className="font-medium underline-offset-2 hover:underline"
          >
            students
          </Link>
          ,{" "}
          <Link
            href={`/school/teachers?${q}`}
            className="font-medium underline-offset-2 hover:underline"
          >
            teachers
          </Link>
          , and{" "}
          <Link
            href={`/school/guardians?${q}`}
            className="font-medium underline-offset-2 hover:underline"
          >
            guardians
          </Link>
          .
        </li>
      </ol>
      {showQuickSetup && (!hasAcademicYear || !hasGrade || !hasSection) ? (
        <SchoolAcademicStarterButton schoolId={schoolId} />
      ) : null}
    </section>
  );
}
