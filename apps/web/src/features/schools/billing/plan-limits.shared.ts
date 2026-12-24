import { getCatalogPlan, type PlanId, type PlanModuleKey } from "@/features/billing/plan-catalog";
import { mergePlanEntitlements, PLAN_MODULE_ORDER } from "@/features/schools/billing/entitlements";

export type ResolvedPlanLimits = {
  planId: PlanId | string;
  maxStudents: number | null;
  maxTeachers: number | null;
  maxAccountants: number | null;
  supportDaysPerWeek: number | null;
  modules: Record<PlanModuleKey, boolean>;
};

export type SchoolPlanUsage = {
  activeStudents: number;
  activeTeachers: number;
  activeAccountants: number;
};

const MODULE_ALIASES: Partial<Record<PlanModuleKey, PlanModuleKey>> = {};

export function parseResolvedPlanLimits(planId: string, entitlements: Record<string, unknown>): ResolvedPlanLimits {
  const catalog = getCatalogPlan(planId);
  const catalogEnt = catalog ? catalog.entitlements : null;
  const merged = mergePlanEntitlements(catalogEnt ? entitlementRecordFromCatalog(catalogEnt) : {}, entitlements);

  const modules = {} as Record<PlanModuleKey, boolean>;
  for (const key of PLAN_MODULE_ORDER) {
    modules[key] = Boolean(catalogEnt?.modules[key]);
  }
  const rawModules = merged.modules;
  if (rawModules && typeof rawModules === "object" && !Array.isArray(rawModules)) {
    for (const key of PLAN_MODULE_ORDER) {
      if (key in (rawModules as Record<string, boolean>)) {
        modules[key] = Boolean((rawModules as Record<string, boolean>)[key]);
      }
    }
  }

  return {
    planId,
    maxStudents: pickLimit(merged.max_students, catalogEnt?.maxStudents ?? null),
    maxTeachers: pickLimit(merged.max_teachers, catalogEnt?.maxTeachers ?? null),
    maxAccountants: pickLimit(merged.max_accountants, catalogEnt?.maxAccountants ?? null),
    supportDaysPerWeek: pickLimit(merged.support_days_per_week, catalogEnt?.supportDaysPerWeek ?? null),
    modules,
  };
}

function pickLimit(raw: unknown, fallback: number | null): number | null {
  if (raw === null) return null;
  if (raw === undefined) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.floor(n) : fallback;
}

function entitlementRecordFromCatalog(ent: {
  maxStudents: number | null;
  maxTeachers: number | null;
  maxAccountants: number | null;
  maxStaff: number | null;
  campusLimit: number | null;
  trialDays: number | null;
  supportDaysPerWeek: number | null;
  supportLevel: string;
  modules: Record<PlanModuleKey, boolean>;
}): Record<string, unknown> {
  return {
    max_students: ent.maxStudents,
    max_teachers: ent.maxTeachers,
    max_accountants: ent.maxAccountants,
    max_staff: ent.maxStaff,
    campus_limit: ent.campusLimit,
    trial_days: ent.trialDays,
    support_days_per_week: ent.supportDaysPerWeek,
    support_level: ent.supportLevel,
    modules: ent.modules,
  };
}

export function planHasModule(limits: ResolvedPlanLimits, module: PlanModuleKey): boolean {
  const key = MODULE_ALIASES[module] ?? module;
  return Boolean(limits.modules[key]);
}

export function planUpgradeHint(): string {
  return "Request an upgrade under Plan & billing.";
}

export function studentCapacityMessage(limits: ResolvedPlanLimits): string {
  if (limits.maxStudents == null) return `Student limit reached. ${planUpgradeHint()}`;
  return `Your plan allows up to ${limits.maxStudents.toLocaleString("en-PK")} active students. ${planUpgradeHint()}`;
}

export function teacherCapacityMessage(limits: ResolvedPlanLimits): string {
  if (limits.maxTeachers == null) return `Teacher limit reached. ${planUpgradeHint()}`;
  return `Your plan allows up to ${limits.maxTeachers} teachers. ${planUpgradeHint()}`;
}

export function accountantCapacityMessage(limits: ResolvedPlanLimits): string {
  if (limits.maxAccountants == null) return `Accountant limit reached. ${planUpgradeHint()}`;
  return `Your plan allows up to ${limits.maxAccountants} accountant${limits.maxAccountants === 1 ? "" : "s"}. ${planUpgradeHint()}`;
}

export function moduleDisabledMessage(module: PlanModuleKey): string {
  return `This feature is not included on your current plan. ${planUpgradeHint()}`;
}

export function canAddActiveStudent(limits: ResolvedPlanLimits, usage: SchoolPlanUsage): boolean {
  if (limits.maxStudents == null) return true;
  return usage.activeStudents < limits.maxStudents;
}

export function canAddTeacher(limits: ResolvedPlanLimits, usage: SchoolPlanUsage): boolean {
  if (limits.maxTeachers == null) return true;
  return usage.activeTeachers < limits.maxTeachers;
}

export function canAddAccountant(limits: ResolvedPlanLimits, usage: SchoolPlanUsage): boolean {
  if (limits.maxAccountants == null) return true;
  return usage.activeAccountants < limits.maxAccountants;
}
