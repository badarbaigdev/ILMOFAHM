"use client";

import { useActionState } from "react";

import { SchoolPlanVariantBadge } from "@/features/billing/plan-variant-mark";
import { classifyPlanChange, isPlanId } from "@/features/billing/plan-catalog";
import { requestSchoolPlanChangeAction, withdrawSchoolPlanChangeAction, type SchoolBillingActionState } from "@/features/schools/billing/actions";
import type { PublicPlanOption, SchoolPlanChangeRequestRow, SchoolPlanSnapshot } from "@/features/schools/billing/queries";
import { PlanPricingCardsGrid } from "@/components/billing/PlanPricingCardsGrid";
import { SchoolBillingPlanEstimator } from "@/features/schools/billing/school-billing-plan-estimator";
import type { PublicMarketingPlanCard } from "@/features/marketing/load-public-pricing";
import { PlanBillingUsageCard } from "@/features/schools/billing/plan-billing-usage-card";
import type { ResolvedPlanLimits, SchoolPlanUsage } from "@/features/schools/billing/plan-limits.shared";
import { formatSubscriptionPeriodRemaining, resolveSubscriptionPeriodRemaining } from "@/features/schools/billing/subscription-period";
import { formatModuleEntitlementLines } from "@/features/schools/billing/entitlements";
import { PlanUpgradeRequestForm } from "@/features/schools/billing/plan-upgrade-request-form";
import { StatusBadge } from "@/features/schools/ui/data-table";
import { schoolUserMessages } from "@/features/schools/ui/user-messages";

const initial: SchoolBillingActionState = { error: null, success: null };

type Props = {
  schoolId: string;
  schoolName: string;
  canManage: boolean;
  current: SchoolPlanSnapshot | null;
  plans: PublicPlanOption[];
  requests: SchoolPlanChangeRequestRow[];
  activeStudentCount: number;
  planCards: PublicMarketingPlanCard[];
  planLimits?: ResolvedPlanLimits | null;
  planUsage?: SchoolPlanUsage | null;
};

function entitlementLines(ent: Record<string, unknown>): string[] {
  const lines: string[] = [];
  const maxStudents = ent.max_students;
  const maxTeachers = ent.max_teachers;
  const maxAccountants = ent.max_accountants;
  const campusLimit = ent.campus_limit;
  const supportDays = ent.support_days_per_week;
  if (maxStudents == null) lines.push("Students: negotiated");
  else lines.push(`Students: up to ${Number(maxStudents).toLocaleString("en-US")} active`);
  if (maxTeachers == null) lines.push("Teachers: negotiated");
  else lines.push(`Teachers: up to ${Number(maxTeachers)}`);
  if (maxAccountants == null) lines.push("Accountants: negotiated");
  else lines.push(`Accountants: up to ${Number(maxAccountants)}`);
  if (campusLimit == null) lines.push("Campuses: multiple (Custom)");
  else lines.push(`Campuses: up to ${Number(campusLimit)}`);
  if (supportDays == null) lines.push("Support: as agreed");
  else lines.push(`Support: ${Number(supportDays)} day${Number(supportDays) === 1 ? "" : "s"} per week`);
  return lines;
}

export function SchoolBillingPanel({
  schoolId,
  schoolName,
  canManage,
  current,
  plans,
  requests,
  activeStudentCount,
  planCards,
  planLimits = null,
  planUsage = null,
}: Props) {
  const [requestState, requestAction, requestPending] = useActionState(requestSchoolPlanChangeAction, initial);
  const [withdrawState, withdrawAction, withdrawPending] = useActionState(withdrawSchoolPlanChangeAction, initial);

  const pending = requests.find((r) => r.status === "pending") ?? null;
  const currentPlanId = current?.planId ?? "";
  const canRequestChanges = Boolean(canManage && current?.subscriptionId && !pending);
  const periodRemaining = current ? resolveSubscriptionPeriodRemaining(current) : null;

  const upgradePlans = plans.filter((p) => {
    if (!currentPlanId) return p.id !== "demo";
    if (p.id === currentPlanId) return false;
    if (!isPlanId(currentPlanId) || !isPlanId(p.id)) return true;
    return classifyPlanChange(currentPlanId, p.id) === "upgrade";
  });

  const downgradePlans = plans.filter((p) => {
    if (!currentPlanId) return false;
    if (p.id === currentPlanId) return false;
    if (!isPlanId(currentPlanId) || !isPlanId(p.id)) return true;
    return classifyPlanChange(currentPlanId, p.id) === "downgrade";
  });

  const currentPlanVariant = current && isPlanId(current.planId) ? { planId: current.planId, planName: current.planName } : null;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border-2 border-teal/30 bg-teal/5 p-5 ring-1 ring-teal/15">
        <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">Current plan</h2>
        <p className="mt-1 text-sm text-muted">{schoolName}</p>
        {current ? (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-2xl font-semibold tracking-tight text-ink">{current.planName}</p>
              {currentPlanVariant ? <SchoolPlanVariantBadge plan={currentPlanVariant} /> : null}
              <StatusBadge status={current.status} />
              <span className="rounded-full bg-teal px-2.5 py-0.5 text-[0.65rem] font-bold tracking-wide text-white uppercase">Your plan</span>
            </div>
            {periodRemaining ? (
              <p className="inline-flex rounded-lg border border-teal/30 bg-paper-elevated px-3 py-1.5 text-sm font-medium text-teal-900">
                {formatSubscriptionPeriodRemaining(periodRemaining)}
              </p>
            ) : null}
            <ul className="space-y-1 text-sm text-ink-soft">
              {entitlementLines(current.entitlements).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {formatModuleEntitlementLines(current.entitlements).length > 0 ? (
              <div className="mt-3">
                <p className="text-xs font-semibold tracking-wide text-muted uppercase">Enabled modules</p>
                <ul className="mt-1 flex flex-wrap gap-1.5">
                  {formatModuleEntitlementLines(current.entitlements).map((label) => (
                    <li key={label} className="rounded-full border border-line bg-paper px-2 py-0.5 text-xs text-ink">
                      {label}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {current.isDefaultAssigned ? (
              <p className="mt-2 text-xs text-muted">New schools start on {current.planName}. You can request an upgrade when you are ready.</p>
            ) : null}
            {current.highlights.length > 0 ? (
              <ul className="mt-3 space-y-1 text-sm text-muted">
                {current.highlights.map((h) => (
                  <li key={h}>— {h}</li>
                ))}
              </ul>
            ) : null}
            <p className="text-xs text-muted">
              Started {new Date(current.startsAt).toLocaleDateString()}
              {current.trialEndsAt ? ` · trial ends ${new Date(current.trialEndsAt).toLocaleDateString()}` : ""}
              {current.renewalAt ? ` · renewal ${new Date(current.renewalAt).toLocaleDateString()}` : ""}
            </p>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">
            We could not find an active plan for your school yet. Refresh this page, or contact ILMOFAHM support if it continues.
          </p>
        )}
      </section>

      {canManage && planLimits && planUsage ? <PlanBillingUsageCard periodRemaining={periodRemaining} limits={planLimits} usage={planUsage} /> : null}

      {canManage && planCards.length > 0 ? <PlanPricingCardsGrid plans={planCards} currentPlanId={currentPlanId} variant="school" /> : null}

      {canManage && current ? (
        <SchoolBillingPlanEstimator plans={plans} currentPlanId={currentPlanId} activeStudentCount={activeStudentCount} />
      ) : null}

      {requestState.error || withdrawState.error ? (
        <p role="alert" className="text-sm text-red-700">
          {requestState.error || withdrawState.error}
        </p>
      ) : null}
      {requestState.success || withdrawState.success ? (
        <p role="status" className="text-sm text-teal">
          {requestState.success || withdrawState.success}
        </p>
      ) : null}

      {pending ? (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="text-sm font-semibold tracking-wide text-amber-950 uppercase">Pending request</h2>
          <p className="mt-2 text-sm text-amber-950">
            {pending.requestType} {pending.targetPlanId ? `→ ${pending.targetPlanId}` : ""} · submitted {new Date(pending.createdAt).toLocaleString()}
          </p>
          {pending.message ? <p className="mt-2 text-sm text-amber-900/80">{pending.message}</p> : null}
          {canManage ? (
            <form action={withdrawAction} className="mt-4">
              <input type="hidden" name="school_id" value={schoolId} />
              <input type="hidden" name="request_id" value={pending.id} />
              <button
                type="submit"
                disabled={withdrawPending}
                className="rounded-md border border-amber-300 bg-paper px-3 py-2 text-sm font-medium text-ink disabled:opacity-60"
              >
                {withdrawPending ? "Withdrawing…" : "Withdraw request"}
              </button>
            </form>
          ) : null}
        </section>
      ) : null}

      {canRequestChanges ? (
        <section className="space-y-6">
          <div id="billing-request-upgrade" className="scroll-mt-6 rounded-2xl border border-line bg-paper-elevated p-5">
            <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">Request upgrade</h2>
            <p className="mt-1 text-sm text-muted">Our team reviews plan changes manually. Your plan stays the same until approved.</p>
            {upgradePlans.length === 0 ? (
              <p className="mt-4 text-sm text-muted">You are already on the highest public tier (or Custom). Contact sales for further options.</p>
            ) : (
              <PlanUpgradeRequestForm
                schoolId={schoolId}
                currentPlanId={currentPlanId}
                plans={upgradePlans}
                formAction={requestAction}
                pending={requestPending}
                submitLabel="Request upgrade"
              />
            )}
          </div>

          <div className="rounded-2xl border border-line bg-paper-elevated p-5">
            <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">Request downgrade</h2>
            {downgradePlans.length === 0 ? (
              <p className="mt-4 text-sm text-muted">No lower public plans are available from your current tier.</p>
            ) : (
              <form action={requestAction} className="mt-4 space-y-3">
                <input type="hidden" name="school_id" value={schoolId} />
                <input type="hidden" name="current_plan_id" value={currentPlanId} />
                <input type="hidden" name="request_type" value="downgrade" />
                <label className="block text-sm">
                  <span className="font-medium text-ink">Target plan</span>
                  <select
                    name="target_plan_id"
                    required
                    className="mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-ink"
                    defaultValue=""
                  >
                    <option value="" disabled>
                      Select plan
                    </option>
                    {downgradePlans.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">
                  <span className="font-medium text-ink">
                    Note <span className="font-normal text-muted">(optional)</span>
                  </span>
                  <textarea name="message" rows={3} className="mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-ink" />
                </label>
                <button
                  type="submit"
                  disabled={requestPending}
                  className="rounded-md border border-line px-4 py-2 text-sm font-medium text-ink disabled:opacity-60"
                >
                  {requestPending ? "Submitting…" : "Request downgrade"}
                </button>
              </form>
            )}
          </div>

          <div className="rounded-2xl border border-line bg-paper-elevated p-5">
            <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">Request cancellation</h2>
            <p className="mt-1 text-sm text-muted">
              Requests cancellation of your ILMOFAHM school plan. Student fee records inside the school are separate.
            </p>
            <form action={requestAction} className="mt-4 space-y-3">
              <input type="hidden" name="school_id" value={schoolId} />
              <input type="hidden" name="current_plan_id" value={currentPlanId} />
              <input type="hidden" name="request_type" value="cancel" />
              <input type="hidden" name="target_plan_id" value="" />
              <label className="block text-sm">
                <span className="font-medium text-ink">
                  Reason <span className="font-normal text-muted">(optional)</span>
                </span>
                <textarea name="message" rows={3} className="mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-ink" />
              </label>
              <button
                type="submit"
                disabled={requestPending}
                className="rounded-md border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-900 disabled:opacity-60"
              >
                {requestPending ? "Submitting…" : "Request cancellation"}
              </button>
            </form>
          </div>
        </section>
      ) : null}

      {canManage && current && !current.subscriptionId ? (
        <p className="text-sm text-amber-900" role="status">
          {schoolUserMessages.planBillingChangesLater}
        </p>
      ) : null}

      <section>
        <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">Recent requests</h2>
        {requests.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No plan change requests yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line/70 rounded-2xl border border-line bg-paper-elevated">
            {requests.map((req) => (
              <li key={req.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <div>
                  <p className="font-medium text-ink">
                    {req.requestType}
                    {req.targetPlanId ? ` → ${req.targetPlanId}` : ""}
                  </p>
                  <p className="text-xs text-muted">{new Date(req.createdAt).toLocaleString()}</p>
                </div>
                <StatusBadge status={req.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
