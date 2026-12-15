import {
  formatDashboardDateLabel,
  type DashboardEventRow,
  type DashboardNoticeRow,
  type FacultyOnLeaveRow,
} from "@/features/schools/dashboard/dashboard-insights.shared";

function EmptyHint({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-line bg-paper px-3 py-4 text-sm text-muted">
      {children}
    </p>
  );
}

export function DashboardInsightPanels({
  facultyOnLeave,
  upcomingEvents,
  notices,
}: {
  facultyOnLeave: FacultyOnLeaveRow[];
  upcomingEvents: DashboardEventRow[];
  notices: DashboardNoticeRow[];
}) {
  return (
    <section
      aria-label="School updates"
      className="mt-6 grid gap-4 xl:grid-cols-3"
    >
      <InsightCard title="Faculty on leave">
        {facultyOnLeave.length === 0 ? (
          <EmptyHint>
            No faculty on leave right now. When staff leave tracking is enabled,
            approved absences will appear here.
          </EmptyHint>
        ) : (
          <ul className="space-y-2">
            {facultyOnLeave.map((row) => (
              <li
                key={row.id}
                className="rounded-xl border border-line bg-paper px-3 py-2.5"
              >
                <p className="text-sm font-medium text-ink">{row.name}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {formatDashboardDateLabel(row.leaveFrom)}
                  {row.leaveTo !== row.leaveFrom
                    ? ` – ${formatDashboardDateLabel(row.leaveTo)}`
                    : null}
                  {row.reason ? ` · ${row.reason}` : null}
                </p>
              </li>
            ))}
          </ul>
        )}
      </InsightCard>

      <InsightCard title="Upcoming events">
        {upcomingEvents.length === 0 ? (
          <EmptyHint>
            No upcoming exams or holidays yet. Add holidays in school setup and
            schedule exams under Examinations.
          </EmptyHint>
        ) : (
          <ul className="space-y-2">
            {upcomingEvents.map((event) => (
              <li
                key={event.id}
                className="rounded-xl border border-line bg-paper px-3 py-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-ink">{event.title}</p>
                  <EventKindBadge kind={event.kind} />
                </div>
                <p className="mt-0.5 text-xs text-muted">{event.subtitle}</p>
              </li>
            ))}
          </ul>
        )}
      </InsightCard>

      <InsightCard title="Notice board">
        {notices.length === 0 ? (
          <EmptyHint>
            No announcements yet. Recent school activity and operational updates
            will be summarized here.
          </EmptyHint>
        ) : (
          <ul className="space-y-2">
            {notices.map((notice) => (
              <li
                key={notice.id}
                className="rounded-xl border border-line bg-paper px-3 py-2.5"
              >
                <p className="text-sm font-medium text-ink">{notice.title}</p>
                <p className="mt-1 text-sm text-muted">{notice.body}</p>
                <p className="mt-2 text-[0.65rem] text-muted">
                  {new Date(notice.postedAt).toLocaleString()}
                </p>
              </li>
            ))}
          </ul>
        )}
      </InsightCard>
    </section>
  );
}

function InsightCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <article className="rounded-2xl border border-line bg-paper-elevated p-5">
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      <div className="mt-3">{children}</div>
    </article>
  );
}

function EventKindBadge({ kind }: { kind: DashboardEventRow["kind"] }) {
  const label =
    kind === "holiday" ? "Holiday" : kind === "exam" ? "Exam" : "Event";
  return (
    <span className="shrink-0 rounded-full bg-teal/10 px-2 py-0.5 text-[0.65rem] font-medium text-teal">
      {label}
    </span>
  );
}
