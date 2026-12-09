import { StatusBadge, formatListDate } from "@/features/schools/ui/data-table";
import type {
  SchoolPasswordRecoveryRow,
  SchoolStaffAuditRow,
} from "@/features/schools/members/staff-ops-queries";

export function SchoolStaffActivityPanel({
  events,
}: {
  events: SchoolStaffAuditRow[];
}) {
  if (events.length === 0) {
    return (
      <p className="text-sm text-muted">
        No recent staff or access activity recorded yet.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="min-w-full text-left text-sm">
        <thead className="border-b border-line bg-paper text-xs text-muted uppercase">
          <tr>
            <th className="px-3 py-2 font-semibold">When</th>
            <th className="px-3 py-2 font-semibold">Action</th>
            <th className="px-3 py-2 font-semibold">Actor role</th>
            <th className="px-3 py-2 font-semibold">Outcome</th>
          </tr>
        </thead>
        <tbody>
          {events.map((row) => (
            <tr key={row.id} className="border-b border-line last:border-0">
              <td className="px-3 py-2 whitespace-nowrap text-muted">
                {formatListDate(row.createdAt.slice(0, 10))}
              </td>
              <td className="px-3 py-2 font-mono text-xs text-ink-soft">
                {row.action}
              </td>
              <td className="px-3 py-2 capitalize">{row.actorRole ?? "—"}</td>
              <td className="px-3 py-2">
                <StatusBadge status={row.outcome} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SchoolPasswordRecoveryPanel({
  requests,
}: {
  requests: SchoolPasswordRecoveryRow[];
}) {
  if (requests.length === 0) {
    return (
      <p className="text-sm text-muted">
        No password recovery requests for this school. Platform operators
        fulfill approved resets.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="min-w-full text-left text-sm">
        <thead className="border-b border-line bg-paper text-xs text-muted uppercase">
          <tr>
            <th className="px-3 py-2 font-semibold">Submitted</th>
            <th className="px-3 py-2 font-semibold">Email</th>
            <th className="px-3 py-2 font-semibold">Role</th>
            <th className="px-3 py-2 font-semibold">Status</th>
          </tr>
        </thead>
        <tbody>
          {requests.map((row) => (
            <tr key={row.id} className="border-b border-line last:border-0">
              <td className="px-3 py-2 whitespace-nowrap text-muted">
                {formatListDate(row.createdAt.slice(0, 10))}
              </td>
              <td className="px-3 py-2">{row.requesterEmail}</td>
              <td className="px-3 py-2 capitalize">
                {row.requesterRole ?? "—"}
              </td>
              <td className="px-3 py-2">
                <StatusBadge status={row.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
