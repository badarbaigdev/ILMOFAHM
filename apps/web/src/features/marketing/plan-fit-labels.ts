import type { PublicFormulaPlanId } from "@/features/billing/plan-catalog";
import { calculateCalculatorMonthlyPrice, isCalculatorPlanAvailable } from "@/features/billing/plan-pricing";
import type { PublicMarketingPlanCard } from "@/features/marketing/load-public-pricing";

export type PlanFitLabel = {
  available: boolean;
  bestFit: boolean;
  monthly: number | null;
};

export function buildPlanFitLabels(formulaPlans: PublicMarketingPlanCard[], activeStudents: number): Map<PublicFormulaPlanId, PlanFitLabel> {
  const result = new Map<PublicFormulaPlanId, PlanFitLabel>();
  const monthlyByPlan = new Map<PublicFormulaPlanId, number>();

  for (const plan of formulaPlans) {
    const planId = plan.id as PublicFormulaPlanId;
    const pricing = plan.pricing;
    if (!pricing || pricing.baseAmount == null || pricing.perStudentAmount == null || pricing.maxStudents == null) {
      result.set(planId, { available: false, bestFit: false, monthly: null });
      continue;
    }

    const available = isCalculatorPlanAvailable(activeStudents, pricing.maxStudents);
    const monthly = available
      ? calculateCalculatorMonthlyPrice({
          baseAmount: pricing.baseAmount,
          perStudentAmount: pricing.perStudentAmount,
          activeStudents,
          maxStudents: pricing.maxStudents,
        })
      : null;

    if (monthly != null) {
      monthlyByPlan.set(planId, monthly);
    }
    result.set(planId, { available, bestFit: false, monthly });
  }

  if (monthlyByPlan.size > 0) {
    const bestMonthly = Math.min(...monthlyByPlan.values());
    for (const [planId, monthly] of monthlyByPlan) {
      const current = result.get(planId);
      if (current && monthly === bestMonthly) {
        result.set(planId, { ...current, bestFit: true });
      }
    }
  }

  return result;
}
