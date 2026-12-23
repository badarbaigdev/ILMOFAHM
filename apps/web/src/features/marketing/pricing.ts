/**
 * Public pricing page — capacity bands and copy for the marketing site.
 * Platform operators manage live plan rows in `subscription_plans` separately.
 */

import { PLAN_CATALOG, type CatalogPlan } from "@/features/billing/plan-catalog";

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
  lead: "Simple monthly pricing in Pakistani rupees (PKR), based on student capacity. Each band includes the full ILMOFAHM module set available today — you pay for scale, not feature add-ons.",
  notice:
    "We confirm your plan and invoice in writing before billing starts. Your ILMOFAHM subscription is separate from tuition and fees you collect from families inside the school.",
} as const;

/** Published capacity tiers for the public pricing grid. */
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
    highlights: ["Student records", "Fee plans", "Attendance", "Report cards"],
  },
  {
    id: "cap-500",
    studentLabel: "Up to 500 students",
    amountLabel: "Rs 5,000",
    summary: "Growing schools that need one system of record.",
    highlights: ["Student records", "Fee plans", "Attendance", "Report cards"],
  },
  {
    id: "cap-1000",
    studentLabel: "Up to 1,000 students",
    amountLabel: "Rs 6,000",
    summary: "Established schools with multiple grades and sections.",
    emphasized: true,
    highlights: ["Student records", "Fee plans", "Attendance", "Report cards"],
  },
  {
    id: "cap-3000",
    studentLabel: "2,000–3,000 students",
    amountLabel: "Rs 7,500",
    summary: "Larger campuses still on a single ILMOFAHM school tenant.",
    highlights: ["Student records", "Fee plans", "Attendance", "Report cards"],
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
          currencyNote: plan.id === "demo" ? "Evaluation tier — quote on request" : "Published tier — quote on request",
        },
    highlights: plan.highlights,
    cta: plan.cta,
    emphasized: plan.emphasized,
  };
}

/** Public cards: Demo, Basic, Premium, Custom. */
export const pricingPlans: readonly PricingPlan[] = PLAN_CATALOG.filter((p) => p.public).map(toPricingPlan);
