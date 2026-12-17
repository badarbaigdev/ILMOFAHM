import { SchoolLogo } from "@/features/schools/ui/school-logo";

function formatDisplayDate(iso: string): string {
  const date = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function AttendancePageHeader({
  schoolId,
  schoolName,
  schoolLogoUrl,
  selectedDate,
  selectedSectionId,
  sectionLabel,
}: {
  schoolId: string;
  schoolName: string;
  schoolLogoUrl?: string | null;
  selectedDate: string;
  selectedSectionId: string;
  sectionLabel?: string | null;
}) {
  const listHref = `/school/attendance?school=${encodeURIComponent(schoolId)}&date=${encodeURIComponent(selectedDate)}`;
  const showingRegister = Boolean(selectedSectionId);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2.5">
        <SchoolLogo schoolName={schoolName} logoUrl={schoolLogoUrl} size="sm" />
        <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-teal uppercase">{schoolName}</p>
      </div>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">Attendance</h1>
      <p className="mt-1 text-sm text-muted">
        {showingRegister ? (
          <>
            <a href={listHref} className="font-medium text-teal no-underline hover:underline">
              All classes
            </a>
            <span className="mx-2 text-line">·</span>
            {sectionLabel ?? "Class"}
            <span className="mx-2 text-line">·</span>
          </>
        ) : null}
        {formatDisplayDate(selectedDate)}
      </p>
    </div>
  );
}
