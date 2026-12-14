import { formatListDate } from "@/features/schools/ui/data-table";
import type { PlatformAuditEventRow } from "@/features/platform/audit/queries";

export function PlatformAuditTable({
  events,
}: {
  events: PlatformAuditEventRow[];
}) {
  if (events.length === 0) {
    return (
      <p className="mt-4 text-sm text-muted">
        No audit events match these filters. Events appear when operators and
        schools perform audited actions (support sessions, provisioning,
        recovery, and more).
      </p>
    );
  }

  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-line">
      <table className="min-w-full text-left text-sm">
        <thead className="border-b border-line bg-paper-elevated text-xs font-semibold tracking-wide text-muted uppercase">
          <tr>
            <th className="px-3 py-2">When</th>
            <th className="px-3 py-2">Action</th>
            <th className="px-3 py-2">Outcome</th>
            <th className="px-3 py-2">School</th>
            <th className="px-3 py-2">Actor</th>
            <th className="px-3 py-2">Target</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {events.map((row) => (
            <tr key={row.id} className="bg-paper align-top">
              <td className="px-3 py-2 whitespace-nowrap text-muted">
                {formatListDate(row.createdAt)}
              </td>
              <td className="px-3 py-2 font-mono text-xs text-ink">
                {row.action}
              </td>
              <td className="px-3 py-2">
                <span className="rounded-full bg-paper-elevated px-2 py-0.5 text-xs">
                  {row.outcome}
                </span>
              </td>
              <td className="px-3 py-2 font-mono text-xs text-muted">
                {row.schoolId ?? "—"}
              </td>
              <td className="px-3 py-2 font-mono text-xs text-muted">
                {row.actorUserId ?? "—"}
                {row.actorRole ? (
                  <span className="mt-0.5 block text-[0.65rem] text-line">
                    {row.actorRole}
                  </span>
                ) : null}
              </td>
              <td className="px-3 py-2 font-mono text-xs text-muted">
                {row.targetType}
                {row.targetId ? (
                  <span className="mt-0.5 block break-all">{row.targetId}</span>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
