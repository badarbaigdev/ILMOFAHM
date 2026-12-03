/**
 * Public pricing page — sourced from the shared billing catalog.
 * Platform operators still manage live rows in `subscription_plans`.
 * Amounts are illustrative — not confirmed commercial prices.
 */

import {
  PLAN_CATALOG,
  type CatalogPlan,
} from "@/features/billing/plan-catalog";

export type BillingInterval = "monthly" | "yearly";

export type PricingPlan = {
  id: string;
  name: string;
  summary: string;
  examplePrice: {
    amountLabel: string;
    interval: BillingInterval;
    currencyNote: string;
  } | null;
  highlights: readonly string[];
  cta: { href: string; label: string };
  emphasized?: boolean;
};

export const pricingPage = {
  heading: "Pricing",
  lead: "Choose a capacity band that matches your school. Demo is for evaluation; Basic and Premium cover the modules shipping today; Custom is quoted for larger networks.",
  notice:
    "Example plan shapes only — commercial amounts are confirmed with you before billing. SaaS plans are separate from student fee collection inside a school.",
} as const;

function toPricingPlan(plan: CatalogPlan): PricingPlan {
  const isCustom = plan.id === "custom";
  return {
    id: plan.id,
    name: plan.name,
    summary: plan.summary,
    examplePrice: isCustom
      ? null
      : {
          amountLabel: "Contact",
          interval: "monthly",
          currencyNote:
            plan.id === "demo"
              ? "Evaluation tier — quote on request"
              : "Example tier — quote on request",
        },
    highlights: plan.highlights,
    cta: plan.cta,
    emphasized: plan.emphasized,
  };
}

/** Public cards: Demo, Basic, Premium, Custom. */
export const pricingPlans: readonly PricingPlan[] = PLAN_CATALOG.filter(
  (p) => p.public,
).map(toPricingPlan);
