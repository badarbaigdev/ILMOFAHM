/**
 * Canonical SaaS plan shapes for ILMOFAHM.
 * Marketing copy, DB seed entitlements, and school billing UI should stay aligned.
 * Amounts stay "Contact" until commercial terms are approved.
 */

export type PlanId = "demo" | "basic" | "standard" | "premium" | "business" | "custom";

/** Paid tiers with a published PKR base + per-student formula. */
export const PUBLIC_FORMULA_PLAN_IDS = ["basic", "standard", "premium", "business"] as const satisfies readonly PlanId[];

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
  | "named_operator";

export type PlanEntitlements = {
  /** Null = negotiated / unlimited in catalog terms. */
  maxStudents: number | null;
  /** Active staff memberships (owner/admin/teacher/accountant/staff). */
  maxStaff: number | null;
  campusLimit: number | null;
  trialDays: number | null;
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
};

export const PLAN_CATALOG: readonly CatalogPlan[] = [
  {
    id: "demo",
    name: "Demo",
    summary: "Time-boxed evaluation workspace with full module access at small scale.",
    public: true,
    entitlements: {
      maxStudents: 50,
      maxStaff: 15,
      campusLimit: 1,
      trialDays: 15,
      supportLevel: "self_serve",
      modules: {
        ...ALL_CORE_MODULES,
        offline_attendance_drafts: true,
      },
    },
    highlights: [
      "Up to 50 students · 15 staff",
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
      maxStudents: 500,
      maxStaff: 80,
      campusLimit: 1,
      trialDays: null,
      supportLevel: "email",
      modules: {
        ...ALL_CORE_MODULES,
        offline_attendance_drafts: true,
      },
    },
    highlights: [
      "Up to 500 students · 80 staff",
      "1 campus",
      "Students, teachers, guardians, staff roles",
      "Classes, timetable, attendance, exams",
      "Fees and inventory",
      "School branding + email support",
    ],
    cta: { href: "/register-school", label: "Register your school" },
  },
  {
    id: "standard",
    name: "Standard",
    summary: "For growing educational institutions.",
    public: true,
    entitlements: {
      maxStudents: 500,
      maxStaff: 80,
      campusLimit: 1,
      trialDays: null,
      supportLevel: "email",
      modules: {
        ...ALL_CORE_MODULES,
        offline_attendance_drafts: true,
      },
    },
    highlights: [
      "Up to 500 students · 80 staff",
      "1 campus",
      "Students, teachers, guardians, staff roles",
      "Classes, timetable, attendance, exams",
      "Fees and inventory",
      "School branding + email support",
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
      maxStudents: 2000,
      maxStaff: 250,
      campusLimit: 5,
      trialDays: null,
      supportLevel: "priority",
      modules: {
        ...ALL_CORE_MODULES,
        multi_campus: true,
        offline_attendance_drafts: true,
        priority_support: true,
      },
    },
    highlights: [
      "Up to 2,000 students · 250 staff",
      "Up to 5 campuses",
      "Everything in Basic",
      "Multi-campus structure",
      "Priority onboarding & support",
      "Attendance offline draft reliability",
    ],
    cta: { href: "/demo", label: "Request a demo" },
  },
  {
    id: "business",
    name: "Business",
    summary: "For large educational institutions.",
    public: true,
    entitlements: {
      maxStudents: 2000,
      maxStaff: 250,
      campusLimit: 5,
      trialDays: null,
      supportLevel: "priority",
      modules: {
        ...ALL_CORE_MODULES,
        multi_campus: true,
        offline_attendance_drafts: true,
        priority_support: true,
      },
    },
    highlights: [
      "Up to 2,000 students · 250 staff",
      "Up to 5 campuses",
      "Everything in Basic",
      "Multi-campus structure",
      "Priority onboarding & support",
      "Attendance offline draft reliability",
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
      maxStaff: null,
      campusLimit: null,
      trialDays: null,
      supportLevel: "named",
      modules: {
        ...ALL_CORE_MODULES,
        multi_campus: true,
        offline_attendance_drafts: true,
        priority_support: true,
        named_operator: true,
      },
    },
    highlights: [
      "Negotiated pricing",
      "Multiple campuses",
      "All available features",
      "Custom student capacity",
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
    max_staff: ent.maxStaff,
    campus_limit: ent.campusLimit,
    trial_days: ent.trialDays,
    support_level: ent.supportLevel,
    modules: ent.modules,
  };
}
