/**
 * Canonical SaaS plan shapes for ILMOFAHM.
 * Marketing copy, DB seed entitlements, and school billing UI should stay aligned.
 * Amounts stay "Contact" until commercial terms are approved.
 */

export type PlanId = "demo" | "basic" | "standard" | "premium" | "business" | "custom";

/** Paid tiers with a published PKR base + per-student formula (public pricing grid). */
export const PUBLIC_FORMULA_PLAN_IDS = ["basic", "premium"] as const satisfies readonly PlanId[];

/** Legacy tiers kept for existing subscriptions; not shown on public pricing. */
export const LEGACY_FORMULA_PLAN_IDS = ["standard", "business"] as const satisfies readonly PlanId[];

export type PublicFormulaPlanId = (typeof PUBLIC_FORMULA_PLAN_IDS)[number];

export function isPublicFormulaPlanId(id: string): id is PublicFormulaPlanId {
  return (PUBLIC_FORMULA_PLAN_IDS as readonly string[]).includes(id);
}

/** SaaS plan assigned to newly registered schools when none is specified. */
export const DEFAULT_INSTITUTION_PLAN_ID: PlanId = "basic";

export type PlanModuleKey =
  | "students"
  | "teachers"
  | "guardians"
  | "members"
  | "classes"
  | "timetable"
  | "attendance"
  | "exams"
  | "fees"
  | "inventory"
  | "branding"
  | "multi_campus"
  | "offline_attendance_drafts"
  | "priority_support"
  | "named_operator"
  | "design_studio"
  | "bulk_management"
  | "activity_logs"
  | "settings_profile"
  | "settings_branding"
  | "settings_campuses"
  | "settings_localization";

export type PlanEntitlements = {
  /** Null = negotiated / unlimited in catalog terms. Aligned with pricing_max_students where applicable. */
  maxStudents: number | null;
  maxTeachers: number | null;
  maxAccountants: number | null;
  /** Active staff memberships (legacy aggregate cap; optional). */
  maxStaff: number | null;
  campusLimit: number | null;
  trialDays: number | null;
  /** Human support coverage (days per week). */
  supportDaysPerWeek: number | null;
  modules: Record<PlanModuleKey, boolean>;
  supportLevel: "self_serve" | "email" | "priority" | "named";
};

export type CatalogPlan = {
  id: PlanId;
  name: string;
  summary: string;
  /** Sort for public pricing cards (demo usually hidden from paid grid). */
  public: boolean;
  emphasized?: boolean;
  entitlements: PlanEntitlements;
  highlights: readonly string[];
  cta: { href: string; label: string };
};

const ALL_CORE_MODULES: Record<PlanModuleKey, boolean> = {
  students: true,
  teachers: true,
  guardians: true,
  members: true,
  classes: true,
  timetable: true,
  attendance: true,
  exams: true,
  fees: true,
  inventory: true,
  branding: true,
  multi_campus: false,
  offline_attendance_drafts: false,
  priority_support: false,
  named_operator: false,
  design_studio: true,
  bulk_management: true,
  activity_logs: true,
  settings_profile: true,
  settings_branding: true,
  settings_campuses: true,
  settings_localization: true,
};

function basicModules(): Record<PlanModuleKey, boolean> {
  return {
    ...ALL_CORE_MODULES,
    exams: false,
    inventory: false,
    branding: false,
    design_studio: false,
    bulk_management: false,
    activity_logs: false,
    settings_branding: false,
    settings_campuses: false,
    settings_localization: false,
    multi_campus: false,
    offline_attendance_drafts: true,
    priority_support: false,
    named_operator: false,
  };
}

function standardModules(): Record<PlanModuleKey, boolean> {
  return {
    ...ALL_CORE_MODULES,
    design_studio: false,
    multi_campus: false,
    offline_attendance_drafts: true,
    priority_support: false,
    named_operator: false,
  };
}

function premiumModules(): Record<PlanModuleKey, boolean> {
  return {
    ...ALL_CORE_MODULES,
    multi_campus: true,
    offline_attendance_drafts: true,
    priority_support: true,
    named_operator: false,
  };
}

function customModules(): Record<PlanModuleKey, boolean> {
  return {
    ...ALL_CORE_MODULES,
    multi_campus: true,
    offline_attendance_drafts: true,
    priority_support: true,
    named_operator: true,
  };
}

export const PLAN_CATALOG: readonly CatalogPlan[] = [
  {
    id: "demo",
    name: "Demo",
    summary: "Time-boxed evaluation workspace with full module access at small scale.",
    public: true,
    entitlements: {
      maxStudents: 50,
      maxTeachers: 5,
      maxAccountants: 1,
      maxStaff: 15,
      campusLimit: 1,
      trialDays: 15,
      supportDaysPerWeek: 1,
      supportLevel: "self_serve",
      modules: {
        ...ALL_CORE_MODULES,
        offline_attendance_drafts: true,
      },
    },
    highlights: [
      "Up to 50 students · 5 teachers · 1 accountant",
      "15-day evaluation window",
      "All current school modules enabled",
      "Attendance offline draft queue included",
      "Self-serve onboarding",
    ],
    cta: { href: "/register-school", label: "Start with a demo" },
  },
  {
    id: "basic",
    name: "Basic",
    summary: "For small schools and academies.",
    public: true,
    entitlements: {
      maxStudents: 200,
      maxTeachers: 10,
      maxAccountants: 1,
      maxStaff: null,
      campusLimit: 1,
      trialDays: null,
      supportDaysPerWeek: 1,
      supportLevel: "email",
      modules: basicModules(),
    },
    highlights: [
      "Up to 200 active students",
      "10 teachers + 1 accountant",
      "Rs. 1,900/mo base + Rs. 25 per active student",
      "Attendance & fee reports with invoices",
      "System-generated student & teacher ID cards",
      "School profile (general details only)",
      "Support team available 1 day per week",
    ],
    cta: { href: "/register-school", label: "Register your school" },
  },
  {
    id: "standard",
    name: "Standard",
    summary: "For growing educational institutions.",
    public: false,
    entitlements: {
      maxStudents: 500,
      maxTeachers: 20,
      maxAccountants: 2,
      maxStaff: null,
      campusLimit: 1,
      trialDays: null,
      supportDaysPerWeek: 2,
      supportLevel: "email",
      modules: standardModules(),
    },
    highlights: [
      "Up to 500 active students",
      "20 teachers + 2 accountants",
      "Everything in Basic, plus exams & inventory",
      "Bulk import & activity logs",
      "Customize branding & localization",
      "Support team available 2 days per week",
    ],
    cta: { href: "/register-school", label: "Register your school" },
  },
  {
    id: "premium",
    name: "Premium",
    summary: "For established schools and colleges.",
    public: true,
    emphasized: true,
    entitlements: {
      maxStudents: 1000,
      maxTeachers: 50,
      maxAccountants: 2,
      maxStaff: null,
      campusLimit: 1,
      trialDays: null,
      supportDaysPerWeek: 5,
      supportLevel: "priority",
      modules: premiumModules(),
    },
    highlights: [
      "Up to 1,000 active students",
      "50 teachers + 2 accountants",
      "Rs. 3,300/mo base + Rs. 15 per active student",
      "Exams, inventory, design studio & bulk tools",
      "Branding, localization & activity logs",
      "Support team on working days",
    ],
    cta: { href: "/demo", label: "Request a demo" },
  },
  {
    id: "business",
    name: "Business",
    summary: "For large educational institutions.",
    public: false,
    entitlements: {
      maxStudents: 5000,
      maxTeachers: 120,
      maxAccountants: 5,
      maxStaff: null,
      campusLimit: 10,
      trialDays: null,
      supportDaysPerWeek: null,
      supportLevel: "priority",
      modules: premiumModules(),
    },
    highlights: [
      "Up to 5,000 active students",
      "120 teachers + 5 accountants",
      "Everything in Premium at scale",
      "Multi-campus structure",
      "Priority onboarding & support",
      "From 1,001 billed students",
    ],
    cta: { href: "/demo", label: "Request a demo" },
  },
  {
    id: "custom",
    name: "Custom",
    summary: "Negotiated pricing for networks and multi-campus groups.",
    public: true,
    entitlements: {
      maxStudents: null,
      maxTeachers: null,
      maxAccountants: null,
      maxStaff: null,
      campusLimit: null,
      trialDays: null,
      supportDaysPerWeek: null,
      supportLevel: "named",
      modules: customModules(),
    },
    highlights: [
      "Negotiated student, teacher & accountant limits",
      "Multiple campuses & networks",
      "All available features",
      "Custom capacity & modules",
      "Centralized management",
      "Dedicated support as agreed",
    ],
    cta: { href: "/contact", label: "Contact sales" },
  },
] as const;

export const PLAN_RANK: Record<PlanId, number> = {
  demo: 10,
  basic: 20,
  standard: 25,
  premium: 30,
  business: 35,
  custom: 40,
};

export function isPlanId(value: string): value is PlanId {
  return value === "demo" || value === "basic" || value === "standard" || value === "premium" || value === "business" || value === "custom";
}

export function getCatalogPlan(id: string): CatalogPlan | null {
  return PLAN_CATALOG.find((p) => p.id === id) ?? null;
}

export type SchoolPlanVariant = {
  planId: PlanId;
  planName: string;
};

export function resolveSchoolPlanVariant(input: { planId: string; planName: string }): SchoolPlanVariant | null {
  if (!isPlanId(input.planId)) return null;
  const catalog = getCatalogPlan(input.planId);
  return {
    planId: input.planId,
    planName: catalog?.name ?? input.planName,
  };
}

export function classifyPlanChange(fromPlanId: string, toPlanId: string): "upgrade" | "downgrade" | "lateral" {
  const from = isPlanId(fromPlanId) ? PLAN_RANK[fromPlanId] : 0;
  const to = isPlanId(toPlanId) ? PLAN_RANK[toPlanId] : 0;
  if (to > from) return "upgrade";
  if (to < from) return "downgrade";
  return "lateral";
}

export function formatStudentCap(max: number | null): string {
  if (max == null) return "Negotiated";
  return `Up to ${max.toLocaleString("en-US")} students`;
}

export function entitlementsToJson(ent: PlanEntitlements): Record<string, unknown> {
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
