"use client";

import { useMemo, useState } from "react";

import { isPublicFormulaPlanId, type PublicFormulaPlanId } from "@/features/billing/plan-catalog";
import { formatCalculatorBreakdown, formatPkr, formatPublishedPlanFormula, type PlanPricingFormula } from "@/features/billing/plan-pricing";
import { PRICING_TIER_PRESENTATION } from "@/features/marketing/pricing-tier-presentation";
import { buildPlanFitLabels } from "@/features/marketing/plan-fit-labels";
import type { PublicMarketingPlanCard } from "@/features/marketing/load-public-pricing";
import type { PublicPlanOption } from "@/features/schools/billing/queries";

const SLIDER_MAX = 2500;

function toMarketingCard(plan: PublicPlanOption, pricing: PlanPricingFormula): PublicMarketingPlanCard {
  const presentation = isPublicFormulaPlanId(plan.id) ? PRICING_TIER_PRESENTATION[plan.id] : null;
  return {
    id: plan.id as PublicMarketingPlanCard["id"],
    name: plan.name,
    summary: plan.summary,
    highlights: plan.highlights,
    cta: { href: "/school/billing", label: "Current workspace" },
    emphasized: plan.id === "premium",
    pricing,
    isEnterpriseQuote: false,
    tierOrder: presentation?.order ?? null,
    tierLabel: presentation?.tierLabel ?? plan.name,
    displayName: presentation?.displayName ?? plan.name,
    studentCapacityLabel: presentation?.studentCapacityLabel ?? null,
    enterpriseSectionLabel: null,
  };
}

export function SchoolBillingPlanEstimator({
  plans,
  currentPlanId,
  activeStudentCount,
}: {
  plans: PublicPlanOption[];
  currentPlanId: string;
  activeStudentCount: number;
}) {
  const initial = Math.min(Math.max(0, activeStudentCount), SLIDER_MAX);
  const [activeStudents, setActiveStudents] = useState(initial);

  const formulaPlans = useMemo(() => {
    return plans.filter((p) => isPublicFormulaPlanId(p.id) && p.pricing != null).map((p) => toMarketingCard(p, p.pricing!));
  }, [plans]);

  const fitByPlanId = useMemo(() => buildPlanFitLabels(formulaPlans, activeStudents), [formulaPlans, activeStudents]);

  const currentPricing = plans.find((p) => p.id === currentPlanId)?.pricing;
  const currentFit = isPublicFormulaPlanId(currentPlanId) && currentPricing ? fitByPlanId.get(currentPlanId) : null;

  return (
    <section className="space-y-6 rounded-2xl border border-line bg-paper-elevated p-5">
      <div>
        <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">Estimated monthly bill</h2>
        <p className="mt-1 text-sm text-muted">
          Based on active students in your school. Subscription invoices are confirmed by ILMOFAHM before billing.
        </p>
      </div>

      <div className="max-w-xl">
        <label htmlFor="school-billing-active-students" className="block">
          <span className="font-display text-3xl text-ink tabular-nums">{activeStudents.toLocaleString("en-PK")}</span>
          <span className="mt-1 block text-sm font-medium text-muted">
            active students
            {activeStudentCount !== activeStudents ? (
              <span className="text-muted"> · {activeStudentCount.toLocaleString("en-PK")} in your directory today</span>
            ) : null}
          </span>
        </label>
        <input
          id="school-billing-active-students"
          type="range"
          min={0}
          max={SLIDER_MAX}
          value={activeStudents}
          onChange={(e) => setActiveStudents(Number(e.target.value))}
          className="mt-3 w-full cursor-pointer accent-teal"
        />
      </div>

      {currentPricing &&
      currentPricing.baseAmount != null &&
      currentPricing.perStudentAmount != null &&
      currentFit?.available &&
      currentFit.monthly != null ? (
        <div className="rounded-xl border-2 border-teal/35 bg-teal/5 px-4 py-4">
          <p className="text-xs font-bold tracking-wide text-teal uppercase">Your current plan</p>
          <p className="mt-2 font-display text-2xl text-ink tabular-nums">
            {formatPkr(currentFit.monthly)}
            <span className="text-sm font-normal text-muted"> / month</span>
          </p>
          <p className="mt-1 text-sm text-ink-soft">
            {formatCalculatorBreakdown(currentPricing.baseAmount, currentPricing.perStudentAmount, activeStudents)}
          </p>
        </div>
      ) : null}

      <div>
        <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">Compare public tiers</h3>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {formulaPlans.map((plan) => {
            const fit = fitByPlanId.get(plan.id as PublicFormulaPlanId) ?? {
              available: false,
              bestFit: false,
              monthly: null,
            };
            const isCurrent = plan.id === currentPlanId;
            const pricing = plan.pricing!;

            return (
              <li
                key={plan.id}
                className={[
                  "rounded-xl border px-4 py-3",
                  isCurrent ? "border-teal bg-teal/5 ring-2 ring-teal/25" : "border-line bg-paper",
                  !fit.available ? "opacity-70" : "",
                ].join(" ")}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-ink">{plan.tierLabel}</p>
                  <div className="flex flex-wrap gap-1">
                    {isCurrent ? (
                      <span className="rounded-full bg-teal px-2 py-0.5 text-[0.6rem] font-bold tracking-wide text-white uppercase">Your plan</span>
                    ) : null}
                    {fit.bestFit && fit.available ? (
                      <span className="rounded-full bg-ink px-2 py-0.5 text-[0.6rem] font-bold tracking-wide text-white uppercase">Best fit</span>
                    ) : null}
                    <span
                      className={[
                        "rounded-full px-2 py-0.5 text-[0.6rem] font-bold tracking-wide uppercase",
                        fit.available ? "bg-emerald-100 text-emerald-900" : "bg-line text-muted",
                      ].join(" ")}
                    >
                      {fit.available ? "Available" : "Over capacity"}
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-xs text-muted">{formatPublishedPlanFormula(pricing.baseAmount!, pricing.perStudentAmount!)}</p>
                <p className="mt-2 font-display text-xl tabular-nums text-ink">
                  {fit.available && fit.monthly != null ? (
                    <>
                      {formatPkr(fit.monthly)}
                      <span className="text-sm font-normal text-muted"> / month</span>
                    </>
                  ) : (
                    "—"
                  )}
                </p>
                {fit.available ? (
                  <p className="mt-1 text-xs text-muted">
                    {formatCalculatorBreakdown(pricing.baseAmount!, pricing.perStudentAmount!, activeStudents)}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
