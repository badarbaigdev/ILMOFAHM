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
  heading: "School management software price — one school, one plan",
  lead: "Illustrative Pakistani rupee amounts per school per month, based on student capacity. Every band includes the modules shipping today — you pay for scale, not à-la-carte add-ons.",
  notice:
    "Example figures for planning conversations only — confirmed quotes come before billing. SaaS subscription is separate from fee collection inside your school.",
} as const;

/** Illustrative capacity tiers for the public pricing grid (not live billing). */
export type CapacityPricingTier = {
  id: string;
  studentLabel: string;
  amountLabel: string;
  summary: string;
  highlights: readonly string[];
  emphasized?: boolean;
};

export const capacityPricingTiers: readonly CapacityPricingTier[] = [
  {
    id: "cap-300",
    studentLabel: "Up to 300 students",
    amountLabel: "Rs 4,000",
    summary: "Single-campus schools starting digitization.",
    highlights: [
      "Student records",
      "Fee plans",
      "Attendance",
      "Report cards",
    ],
  },
  {
    id: "cap-500",
    studentLabel: "Up to 500 students",
    amountLabel: "Rs 5,000",
    summary: "Growing schools that need one system of record.",
    highlights: [
      "Student records",
      "Fee plans",
      "Attendance",
      "Report cards",
    ],
  },
  {
    id: "cap-1000",
    studentLabel: "Up to 1,000 students",
    amountLabel: "Rs 6,000",
    summary: "Established schools with multiple grades and sections.",
    emphasized: true,
    highlights: [
      "Student records",
      "Fee plans",
      "Attendance",
      "Report cards",
    ],
  },
  {
    id: "cap-3000",
    studentLabel: "2,000–3,000 students",
    amountLabel: "Rs 7,500",
    summary: "Larger campuses still on a single ILMOFAHM school tenant.",
    highlights: [
      "Student records",
      "Fee plans",
      "Attendance",
      "Report cards",
    ],
  },
] as const;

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
