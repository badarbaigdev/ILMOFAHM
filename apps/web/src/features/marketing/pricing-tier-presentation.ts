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
    displayName: "Starter",
    studentCapacityLabel: "Up to 200 students",
  },
  standard: {
    order: "02",
    tierLabel: "Standard",
    displayName: "Growth",
    studentCapacityLabel: "Up to 500 students",
  },
  premium: {
    order: "03",
    tierLabel: "Premium",
    displayName: "Premium",
    studentCapacityLabel: "Up to 1,000 students",
  },
  business: {
    order: "04",
    tierLabel: "Business",
    displayName: "Large Institutions",
    studentCapacityLabel: "More than 1,000 students",
  },
};

export const ENTERPRISE_PRESENTATION = {
  order: "05",
  tierLabel: "Custom",
  sectionLabel: "Enterprise",
} as const;

export const PUBLIC_PRICING_PAGE_PLAN_IDS: PlanId[] = [...PUBLIC_FORMULA_PLAN_IDS, "custom"];
