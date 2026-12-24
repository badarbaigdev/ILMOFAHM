import type { ResolvedPlanLimits, SchoolPlanUsage } from "./plan-limits.shared";

export type StaffQuotaKind = "teachers" | "accountants";

export type StaffQuotaRow = {
  kind: StaffQuotaKind;
  label: string;
  active: number;
  pendingInvites: number;
  max: number | null;
  /** Open slots on the plan (null when max is negotiated). */
  remaining: number | null;
};

export type StaffQuotaSnapshot = {
  teachers: StaffQuotaRow;
  accountants: StaffQuotaRow;
};

export function remainingStaffSlots(max: number | null, active: number, pendingInvites: number): number | null {
  if (max == null) return null;
  return Math.max(0, max - active - pendingInvites);
}

export function buildStaffQuotaSnapshot(limits: ResolvedPlanLimits, usage: SchoolPlanUsage): StaffQuotaSnapshot {
  const teacherPending = usage.pendingTeacherInvites ?? 0;
  const accountantPending = usage.pendingAccountantInvites ?? 0;

  return {
    teachers: {
      kind: "teachers",
      label: "Teachers",
      active: usage.activeTeachers,
      pendingInvites: teacherPending,
      max: limits.maxTeachers,
      remaining: remainingStaffSlots(limits.maxTeachers, usage.activeTeachers, teacherPending),
    },
    accountants: {
      kind: "accountants",
      label: "Accountants",
      active: usage.activeAccountants,
      pendingInvites: accountantPending,
      max: limits.maxAccountants,
      remaining: remainingStaffSlots(limits.maxAccountants, usage.activeAccountants, accountantPending),
    },
  };
}

export function formatQuotaCap(max: number | null): string {
  if (max == null) return "Negotiated on your plan";
  return `${max} included on your plan`;
}

export function formatQuotaRemaining(remaining: number | null): string {
  if (remaining == null) return "—";
  return String(remaining);
}
