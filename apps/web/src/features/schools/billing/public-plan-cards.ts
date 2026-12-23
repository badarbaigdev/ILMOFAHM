import { buildPublicMarketingPlanCards, type PublicMarketingPlanCard } from "@/features/marketing/load-public-pricing";

import type { PublicPlanOption } from "./queries";

export function buildSchoolBillingPlanCards(plans: PublicPlanOption[]): PublicMarketingPlanCard[] {
  return buildPublicMarketingPlanCards(
    plans.map((plan) => ({
      id: plan.id,
      name: plan.name,
      summary: plan.summary,
      highlights: plan.highlights,
      pricing_base_amount: plan.pricing?.baseAmount ?? null,
      pricing_per_student_amount: plan.pricing?.perStudentAmount ?? null,
      pricing_max_students: plan.pricing?.maxStudents ?? null,
      pricing_min_students: plan.pricing?.minStudents ?? null,
    })),
  );
}
