import type { SchoolActivityLogRow } from "@/features/schools/logs/queries";

function formatLogWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function SchoolActivityLogPanel({ entries }: { entries: SchoolActivityLogRow[] }) {
  if (entries.length === 0) {
    return (
      <p className="text-sm text-muted">
        Nothing here yet. When attendance is submitted or messages go out to teachers, you&apos;ll see them listed.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-line rounded-2xl border border-line bg-paper-elevated">
      {entries.map((entry) => (
        <li key={entry.id} className="px-4 py-4 sm:px-5">
          <p className="text-sm leading-relaxed text-ink">{entry.summary}</p>
          <p className="mt-1 text-xs text-muted">{formatLogWhen(entry.createdAt)}</p>
        </li>
      ))}
    </ul>
  );
}
