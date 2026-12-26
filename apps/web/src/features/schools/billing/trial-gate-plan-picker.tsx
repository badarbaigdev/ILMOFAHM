"use client";

import { useActionState, useEffect } from "react";

import { formatPkr, formatPublishedPlanFormula } from "@/features/billing/plan-pricing";
import { classifyPlanChange } from "@/features/billing/plan-catalog";
import type { PublicMarketingPlanCard } from "@/features/marketing/load-public-pricing";
import { requestSchoolPlanChangeAction, type SchoolBillingActionState } from "@/features/schools/billing/actions";

const initial: SchoolBillingActionState = { error: null, success: null };

type Props = {
  schoolId: string;
  currentPlanId: string;
  plans: PublicMarketingPlanCard[];
  hasPendingPlanRequest: boolean;
  onSubmitted: () => void;
};

export function TrialGatePlanPicker({ schoolId, currentPlanId, plans, hasPendingPlanRequest, onSubmitted }: Props) {
  const [state, action, pending] = useActionState(requestSchoolPlanChangeAction, initial);

  useEffect(() => {
    if (state.success) {
      onSubmitted();
    }
  }, [state.success, onSubmitted]);

  const choosable = plans.filter((p) => !p.isEnterpriseQuote && p.pricing?.baseAmount != null);

  return (
    <div className="max-h-[70vh] overflow-y-auto pr-1">
      {hasPendingPlanRequest ? (
        <p role="status" className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          You already have a pending plan request. Our team will review it — editing stays paused until it is approved.
        </p>
      ) : null}
      {state.error ? (
        <p role="alert" className="mb-4 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
      <ul className="grid gap-4 sm:grid-cols-2">
        {choosable.map((plan) => {
          const pricing = plan.pricing!;
          const change = classifyPlanChange(currentPlanId, plan.id);
          const requestType = change === "downgrade" ? "downgrade" : "upgrade";
          const isCurrent = plan.id === currentPlanId;
          return (
            <li key={plan.id} className="flex flex-col rounded-2xl border border-line bg-paper p-4">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">{plan.tierLabel ?? plan.name}</p>
              <p className="mt-1 font-display text-2xl font-semibold text-ink">{formatPkr(pricing.baseAmount!)}</p>
              <p className="text-xs text-muted">{formatPublishedPlanFormula(pricing.baseAmount!, pricing.perStudentAmount!)}</p>
              <ul className="mt-3 flex-1 space-y-1 text-xs text-muted">
                {plan.highlights.slice(0, 4).map((line) => (
                  <li key={line}>· {line}</li>
                ))}
              </ul>
              {isCurrent ? (
                <form action={action} className="mt-4">
                  <input type="hidden" name="school_id" value={schoolId} />
                  <input type="hidden" name="current_plan_id" value={currentPlanId} />
                  <input type="hidden" name="target_plan_id" value={plan.id} />
                  <input type="hidden" name="request_type" value="upgrade" />
                  <input type="hidden" name="renewal_after_trial" value="1" />
                  <input type="hidden" name="message" value="Trial renewal — activate paid plan after trial ended." />
                  <button
                    type="submit"
                    disabled={pending || hasPendingPlanRequest}
                    className="w-full rounded-md bg-teal px-3 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {pending ? "Submitting…" : `Request ${plan.displayName ?? plan.name} activation`}
                  </button>
                </form>
              ) : (
                <form action={action} className="mt-4">
                  <input type="hidden" name="school_id" value={schoolId} />
                  <input type="hidden" name="current_plan_id" value={currentPlanId} />
                  <input type="hidden" name="target_plan_id" value={plan.id} />
                  <input type="hidden" name="request_type" value={requestType} />
                  <input type="hidden" name="message" value="Submitted from trial ended dialog after trial expiry." />
                  <button
                    type="submit"
                    disabled={pending || hasPendingPlanRequest}
                    className="w-full rounded-md bg-teal px-3 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {pending ? "Submitting…" : `Request ${plan.displayName ?? plan.name}`}
                  </button>
                </form>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
