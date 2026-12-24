/** Client-safe plan limit helpers (no server-only). For loaders use `plan-limits.server`. */
export type { ResolvedPlanLimits, SchoolPlanUsage } from "./plan-limits.shared";
export {
  accountantCapacityMessage,
  canAddAccountant,
  canAddActiveStudent,
  canAddTeacher,
  moduleDisabledMessage,
  parseResolvedPlanLimits,
  planHasModule,
  planUpgradeHint,
  studentCapacityMessage,
  teacherCapacityMessage,
} from "./plan-limits.shared";
