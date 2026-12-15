import Link from "next/link";

export type SchoolConsoleBreadcrumbSegment = {
  label: string;
  href?: string;
};

type Props = {
  schoolId: string;
  schoolName: string;
  segments: SchoolConsoleBreadcrumbSegment[];
};

/** Prominent in-content breadcrumbs (no header strip). */
export function SchoolConsoleBreadcrumbs({
  schoolId,
  schoolName,
  segments,
}: Props) {
  const dashboardHref = `/school?school=${encodeURIComponent(schoolId)}`;

  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm md:text-base">
      <ol className="flex flex-wrap items-center gap-y-1">
        <li>
          <Link
            href={dashboardHref}
            className="font-semibold text-[#1a222b] underline-offset-2 hover:text-teal hover:underline"
          >
            {schoolName}
          </Link>
        </li>
        {segments.map((segment, index) => {
          const isLast = index === segments.length - 1;
          return (
            <li key={`${segment.label}-${index}`} className="flex items-center">
              <span
                className="mx-2 font-semibold text-muted select-none"
                aria-hidden
              >
                /
              </span>
              {segment.href && !isLast ? (
                <Link
                  href={segment.href}
                  className="font-semibold text-[#1a222b] underline-offset-2 hover:text-teal hover:underline"
                >
                  {segment.label}
                </Link>
              ) : (
                <span
                  className={
                    isLast
                      ? "font-semibold text-ink"
                      : "font-semibold text-[#1a222b]"
                  }
                  aria-current={isLast ? "page" : undefined}
                >
                  {segment.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
