import type { SubscriptionPeriodRemaining } from "@/features/schools/billing/subscription-period";
import { formatSubscriptionPeriodRemaining } from "@/features/schools/billing/subscription-period";
import type { ResolvedPlanLimits, SchoolPlanUsage } from "@/features/schools/billing/plan-limits.shared";

type Props = {
  periodRemaining: SubscriptionPeriodRemaining | null;
  limits: ResolvedPlanLimits;
  usage: SchoolPlanUsage;
};

function remainingSlots(max: number | null, used: number, pending = 0): number | null {
  if (max == null) return null;
  return Math.max(0, max - used - pending);
}

export function PlanBillingUsageCard({ periodRemaining, limits, usage }: Props) {
  const studentRemaining = remainingSlots(limits.maxStudents, usage.activeStudents);
  const teacherRemaining = remainingSlots(limits.maxTeachers, usage.activeTeachers, usage.pendingTeacherInvites);
  const accountantRemaining = remainingSlots(limits.maxAccountants, usage.activeAccountants, usage.pendingAccountantInvites);
  const campusRemaining = remainingSlots(limits.campusLimit, usage.activeCampuses);

  return (
    <section className="rounded-2xl border border-line bg-paper-elevated p-5" aria-labelledby="plan-usage-heading">
      <h2 id="plan-usage-heading" className="text-sm font-semibold tracking-wide text-ink uppercase">
        Plan usage &amp; remaining
      </h2>
      <p className="mt-1 text-xs text-muted">Counts are enforced when you add students, staff, campuses, and invites.</p>

      {periodRemaining ? (
        <p className="mt-4 inline-flex rounded-lg border border-teal/30 bg-teal/5 px-3 py-2 text-sm font-semibold text-teal-900" role="status">
          {formatSubscriptionPeriodRemaining(periodRemaining)}
        </p>
      ) : (
        <p className="mt-4 text-sm text-muted">No trial or renewal countdown is active for this subscription.</p>
      )}

      <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <UsageRow label="Active students" active={usage.activeStudents} remaining={studentRemaining} max={limits.maxStudents} />
        <UsageRow
          label="Teacher accounts"
          active={usage.activeTeachers}
          pending={usage.pendingTeacherInvites}
          remaining={teacherRemaining}
          max={limits.maxTeachers}
        />
        <UsageRow
          label="Accountants"
          active={usage.activeAccountants}
          pending={usage.pendingAccountantInvites}
          remaining={accountantRemaining}
          max={limits.maxAccountants}
        />
        <UsageRow label="Active campuses" active={usage.activeCampuses} remaining={campusRemaining} max={limits.campusLimit} />
        <UsageRow
          label="Support (days/week)"
          active={limits.supportDaysPerWeek}
          remaining={null}
          max={null}
          suffix={limits.supportDaysPerWeek == null ? "As agreed" : undefined}
        />
      </dl>
    </section>
  );
}

function UsageRow({
  label,
  active,
  pending,
  remaining,
  max,
  pendingOnly = false,
  suffix,
}: {
  label: string;
  active: number | null;
  pending?: number;
  remaining: number | null;
  max: number | null;
  pendingOnly?: boolean;
  suffix?: string;
}) {
  const atCap = remaining === 0;
  return (
    <div className="rounded-lg border border-line bg-paper px-3 py-2">
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className="mt-1 text-sm text-ink">
        {suffix ? (
          <span className="font-medium">{suffix}</span>
        ) : pendingOnly ? (
          <span className="font-medium">{active ?? 0} pending</span>
        ) : (
          <>
            <span className="font-medium">{active ?? 0}</span>
            {pending ? <span className="text-muted"> · {pending} invited</span> : null}
            {max != null ? (
              <span className={`block text-xs ${atCap ? "text-red-700" : "text-muted"}`}>
                {remaining != null ? `${remaining} of ${max} remaining` : `Limit ${max}`}
              </span>
            ) : (
              <span className="block text-xs text-muted">Negotiated</span>
            )}
          </>
        )}
      </dd>
    </div>
  );
}
