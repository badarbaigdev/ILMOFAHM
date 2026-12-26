"use client";

import { PlanPricingCardsGrid } from "@/components/billing/PlanPricingCardsGrid";
import type { PublicMarketingPlanCard } from "@/features/marketing/load-public-pricing";

export function MarketingPlanPricingGrid({ plans }: { plans: PublicMarketingPlanCard[] }) {
  return <PlanPricingCardsGrid plans={plans} variant="marketing" />;
}
