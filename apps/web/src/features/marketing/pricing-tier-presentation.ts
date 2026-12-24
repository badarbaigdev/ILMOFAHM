import { isPublicFormulaPlanId, type PlanId, type PublicFormulaPlanId, PUBLIC_FORMULA_PLAN_IDS } from "@/features/billing/plan-catalog";

export { PUBLIC_FORMULA_PLAN_IDS, isPublicFormulaPlanId };
export type { PublicFormulaPlanId };

export type PricingTierPresentation = {
  order: string;
  tierLabel: string;
  displayName: string;
  studentCapacityLabel: string;
};

export const PRICING_TIER_PRESENTATION: Record<PublicFormulaPlanId, PricingTierPresentation> = {
  basic: {
    order: "01",
    tierLabel: "Basic",
    displayName: "Basic",
    studentCapacityLabel: "Up to 200 students",
  },
  premium: {
    order: "02",
    tierLabel: "Premium",
    displayName: "Premium",
    studentCapacityLabel: "Up to 1,000 students",
  },
};

export const ENTERPRISE_PRESENTATION = {
  order: "03",
  tierLabel: "Custom",
  sectionLabel: "Enterprise",
} as const;

/** Public pricing page: Basic, Premium, Custom (three cards). */
export const PUBLIC_PRICING_PAGE_PLAN_IDS: PlanId[] = [...PUBLIC_FORMULA_PLAN_IDS, "custom"];
