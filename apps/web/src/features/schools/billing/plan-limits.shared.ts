import { getCatalogPlan, type PlanId, type PlanModuleKey } from "@/features/billing/plan-catalog";
import { mergePlanEntitlements, PLAN_MODULE_ORDER } from "@/features/schools/billing/entitlements";

export type ResolvedPlanLimits = {
  planId: PlanId | string;
  maxStudents: number | null;
  maxTeachers: number | null;
  maxAccountants: number | null;
  campusLimit: number | null;
  supportDaysPerWeek: number | null;
  modules: Record<PlanModuleKey, boolean>;
};

export type SchoolPlanUsage = {
  activeStudents: number;
  activeTeachers: number;
  activeAccountants: number;
  activeCampuses: number;
  pendingTeacherInvites: number;
  pendingAccountantInvites: number;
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
    campusLimit: pickLimit(merged.campus_limit, catalogEnt?.campusLimit ?? null),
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

function billingHint(): string {
  return `Open Plan & billing to request an upgrade.`;
}

export function studentCapacityMessage(limits: ResolvedPlanLimits, usage?: SchoolPlanUsage): string {
  if (limits.maxStudents == null) {
    return `You have reached the student limit on your plan. ${billingHint()}`;
  }
  if (!usage) {
    return `Your plan includes up to ${limits.maxStudents.toLocaleString("en-PK")} active students. ${billingHint()}`;
  }
  const active = usage.activeStudents;
  const remaining = Math.max(0, limits.maxStudents - active);
  if (remaining <= 0) {
    return `Your plan includes ${limits.maxStudents.toLocaleString("en-PK")} active students and you already have ${active.toLocaleString("en-PK")}. You cannot add more until you upgrade. ${billingHint()}`;
  }
  return `Your plan includes ${limits.maxStudents.toLocaleString("en-PK")} active students (${active.toLocaleString("en-PK")} in use, ${remaining.toLocaleString("en-PK")} remaining). ${billingHint()}`;
}

export function teacherCapacityMessage(limits: ResolvedPlanLimits, usage?: SchoolPlanUsage): string {
  if (limits.maxTeachers == null) {
    return `You have reached the teacher limit on your plan. ${billingHint()}`;
  }
  if (!usage) {
    return `Your plan includes up to ${limits.maxTeachers} active teacher accounts. ${billingHint()}`;
  }
  const active = usage.activeTeachers;
  const pending = usage.pendingTeacherInvites ?? 0;
  const remaining = Math.max(0, limits.maxTeachers - active - pending);
  if (remaining <= 0) {
    return `Your plan includes ${limits.maxTeachers} teacher seat${limits.maxTeachers === 1 ? "" : "s"} (${active} active member${active === 1 ? "" : "s"}, ${pending} pending invite${pending === 1 ? "" : "s"}). Revoke a pending invite, remove a member, or upgrade before inviting again. ${billingHint()}`;
  }
  return `Your plan includes ${limits.maxTeachers} teacher seat${limits.maxTeachers === 1 ? "" : "s"} (${active} active, ${pending} invited, ${remaining} remaining). ${billingHint()}`;
}

export function accountantCapacityMessage(limits: ResolvedPlanLimits, usage?: SchoolPlanUsage): string {
  if (limits.maxAccountants == null) {
    return `You have reached the accountant limit on your plan. ${billingHint()}`;
  }
  if (!usage) {
    return `Your plan includes up to ${limits.maxAccountants} accountant${limits.maxAccountants === 1 ? "" : "s"}. ${billingHint()}`;
  }
  const active = usage.activeAccountants;
  const pending = usage.pendingAccountantInvites ?? 0;
  const remaining = Math.max(0, (limits.maxAccountants ?? 0) - active - pending);
  if (limits.maxAccountants != null && remaining <= 0) {
    return `Your plan includes ${limits.maxAccountants} accountant${limits.maxAccountants === 1 ? "" : "s"}: ${active} active and ${pending} pending invite${pending === 1 ? "" : "s"}. Revoke a pending invite, remove an accountant, or upgrade before inviting again. ${billingHint()}`;
  }
  return `Your plan includes ${limits.maxAccountants} accountant${limits.maxAccountants === 1 ? "" : "s"} (${active} active, ${pending} invited, ${remaining} remaining). ${billingHint()}`;
}

export function moduleDisabledMessage(module: PlanModuleKey): string {
  const label = module.replace(/_/g, " ");
  return `The ${label} feature is not included on your current plan. ${billingHint()}`;
}

export function canAddActiveStudent(limits: ResolvedPlanLimits, usage: SchoolPlanUsage): boolean {
  if (limits.maxStudents == null) return true;
  return usage.activeStudents < limits.maxStudents;
}

export function canAddTeacher(limits: ResolvedPlanLimits, usage: SchoolPlanUsage): boolean {
  if (limits.maxTeachers == null) return true;
  const pending = usage.pendingTeacherInvites ?? 0;
  return usage.activeTeachers + pending < limits.maxTeachers;
}

export function canAddAccountant(limits: ResolvedPlanLimits, usage: SchoolPlanUsage): boolean {
  if (limits.maxAccountants == null) return true;
  const pending = usage.pendingAccountantInvites ?? 0;
  return usage.activeAccountants + pending < limits.maxAccountants;
}

export function canAddCampus(limits: ResolvedPlanLimits, usage: SchoolPlanUsage): boolean {
  if (!planHasModule(limits, "settings_campuses") && limits.planId !== "custom") {
    return false;
  }
  if (limits.campusLimit == null) return true;
  return usage.activeCampuses < limits.campusLimit;
}

export function campusCapacityMessage(limits: ResolvedPlanLimits, usage?: SchoolPlanUsage): string {
  if (limits.campusLimit == null) {
    return `Your Custom plan supports multiple campuses as agreed. Contact support if you need more capacity.`;
  }
  if (!usage) {
    return `Your plan includes up to ${limits.campusLimit} campus${limits.campusLimit === 1 ? "" : "es"}.`;
  }
  const remaining = Math.max(0, limits.campusLimit - usage.activeCampuses);
  if (remaining <= 0) {
    return `Your plan includes ${limits.campusLimit} campus${limits.campusLimit === 1 ? "" : "es"} and you already have ${usage.activeCampuses} active. Upgrade to Custom for multiple campuses. Open Plan & billing.`;
  }
  return `Your plan includes ${limits.campusLimit} campus${limits.campusLimit === 1 ? "" : "es"} (${usage.activeCampuses} active, ${remaining} remaining).`;
}
