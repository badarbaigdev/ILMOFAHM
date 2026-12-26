import { isPublicFormulaPlanId, type PlanId, type PublicFormulaPlanId } from "@/features/billing/plan-catalog";

export type FormulaPlanDefaults = {
  baseAmount: number;
  perStudentAmount: number;
  maxStudents: number;
  /** Lower bound for active-student billing (Business tier). */
  minStudents?: number;
};

/** Standard defaults when DB pricing columns are unset (PKR, monthly). */
export const DEFAULT_PLAN_PRICING: Record<PublicFormulaPlanId, FormulaPlanDefaults> = {
  basic: { baseAmount: 1900, perStudentAmount: 25, maxStudents: 200 },
  premium: { baseAmount: 3300, perStudentAmount: 15, maxStudents: 1000 },
};

/** Legacy tiers (not on public pricing); used when normalizing old subscription rows. */
const LEGACY_PLAN_PRICING: Partial<Record<PlanId, FormulaPlanDefaults>> = {
  standard: { baseAmount: 2400, perStudentAmount: 15, maxStudents: 500 },
  business: { baseAmount: 4800, perStudentAmount: 10, maxStudents: 5000, minStudents: 1001 },
};

export type PlanPricingFormula = {
  planId: PlanId;
  baseAmount: number | null;
  perStudentAmount: number | null;
  maxStudents: number | null;
  minStudents: number | null;
};

export function normalizePlanPricingRow(
  planId: string,
  row: {
    pricing_base_amount?: number | string | null;
    pricing_per_student_amount?: number | string | null;
    pricing_max_students?: number | string | null;
    pricing_min_students?: number | string | null;
  },
): PlanPricingFormula {
  const parseNum = (v: unknown): number | null => {
    if (v == null || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };

  const baseAmount = parseNum(row.pricing_base_amount);
  const perStudentAmount = parseNum(row.pricing_per_student_amount);
  const maxStudentsRaw = parseNum(row.pricing_max_students);
  const maxStudents = maxStudentsRaw != null ? Math.floor(maxStudentsRaw) : null;
  const minStudentsRaw = parseNum(row.pricing_min_students);
  const minStudents = minStudentsRaw != null ? Math.floor(minStudentsRaw) : null;

  if (isPublicFormulaPlanId(planId)) {
    const defaults = DEFAULT_PLAN_PRICING[planId];
    return {
      planId,
      baseAmount: baseAmount ?? defaults.baseAmount,
      perStudentAmount: perStudentAmount ?? defaults.perStudentAmount,
      maxStudents: maxStudents ?? defaults.maxStudents,
      minStudents: minStudents ?? defaults.minStudents ?? null,
    };
  }

  const legacy = LEGACY_PLAN_PRICING[planId as PlanId];
  if (legacy) {
    return {
      planId: planId as PlanId,
      baseAmount: baseAmount ?? legacy.baseAmount,
      perStudentAmount: perStudentAmount ?? legacy.perStudentAmount,
      maxStudents: maxStudents ?? legacy.maxStudents,
      minStudents: minStudents ?? legacy.minStudents ?? null,
    };
  }

  return {
    planId: planId as PlanId,
    baseAmount,
    perStudentAmount,
    maxStudents,
    minStudents,
  };
}

/** Active students billed for the month (clamped to plan min/max). */
export function clampActiveStudentsForPlan(activeStudents: number, maxStudents: number, minStudents = 0): number {
  const n = Math.floor(activeStudents);
  if (!Number.isFinite(n) || n < 0) return minStudents > 0 ? minStudents : 0;
  const cap = Math.max(1, maxStudents);
  const floor = Math.max(0, Math.min(minStudents, cap));
  return Math.min(Math.max(n, floor), cap);
}

export function calculateMonthlyPlanPrice(formula: {
  baseAmount: number;
  perStudentAmount: number;
  activeStudents: number;
  maxStudents: number;
  minStudents?: number;
}): number {
  const students = clampActiveStudentsForPlan(formula.activeStudents, formula.maxStudents, formula.minStudents ?? 0);
  const total = formula.baseAmount + formula.perStudentAmount * students;
  return Math.round(total * 100) / 100;
}

/** Public calculator: uses the slider count as-is (no Business billing floor), capped at plan max. */
export function calculateCalculatorMonthlyPrice(formula: {
  baseAmount: number;
  perStudentAmount: number;
  activeStudents: number;
  maxStudents: number;
}): number {
  const students = clampActiveStudentsForPlan(formula.activeStudents, formula.maxStudents, 0);
  const total = formula.baseAmount + formula.perStudentAmount * students;
  return Math.round(total * 100) / 100;
}

export function isCalculatorPlanAvailable(activeStudents: number, maxStudents: number): boolean {
  const n = Math.floor(activeStudents);
  if (!Number.isFinite(n) || n < 0) return false;
  return n <= Math.max(1, maxStudents);
}

export function formatPublishedPlanFormula(baseAmount: number, perStudentAmount: number): string {
  return `${formatPkrDecimal(baseAmount)} base + ${formatPkrDecimal(perStudentAmount)} per active student`;
}

export function formatCalculatorBreakdown(baseAmount: number, perStudentAmount: number, activeStudents: number): string {
  const students = Math.max(0, Math.floor(activeStudents));
  return `${formatPkrDecimal(baseAmount)} base + ${formatPkrDecimal(perStudentAmount)} × ${students.toLocaleString("en-PK")} students`;
}

export function formatPkr(amount: number): string {
  const rounded = Math.round(amount);
  return `Rs. ${rounded.toLocaleString("en-PK")}`;
}

export function formatPkrDecimal(amount: number): string {
  return `Rs. ${amount.toLocaleString("en-PK", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function isFormulaPricingEditablePlanId(planId: string): boolean {
  return isPublicFormulaPlanId(planId);
}
