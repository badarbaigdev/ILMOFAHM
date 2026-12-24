import type { SchoolPlanSnapshot } from "@/features/schools/billing/queries";
import { resolveSubscriptionPeriodRemaining, type SubscriptionPeriodRemaining } from "@/features/schools/billing/subscription-period";

export type SchoolSubscriptionAccessPhase = "active" | "trialing" | "trial_pending_start" | "expired" | "blocked";

export type SchoolSubscriptionAccess = {
  phase: SchoolSubscriptionAccessPhase;
  planId: string;
  planName: string;
  status: string;
  trialEndsAt: string | null;
  periodRemaining: SubscriptionPeriodRemaining | null;
  writesBlocked: boolean;
  showTrialCountdown: boolean;
  showExpiredGate: boolean;
};

const WRITE_BLOCKED_STATUSES = new Set(["expired", "suspended", "cancelled"]);

export function resolveSchoolSubscriptionAccess(
  snapshot: Pick<SchoolPlanSnapshot, "planId" | "planName" | "status" | "trialEndsAt" | "renewalAt"> | null,
): SchoolSubscriptionAccess | null {
  if (!snapshot) return null;

  const status = snapshot.status;
  const writesBlocked = WRITE_BLOCKED_STATUSES.has(status);
  const periodRemaining = resolveSubscriptionPeriodRemaining(snapshot);

  if (writesBlocked) {
    return {
      phase: status === "expired" ? "expired" : "blocked",
      planId: snapshot.planId,
      planName: snapshot.planName,
      status,
      trialEndsAt: snapshot.trialEndsAt,
      periodRemaining: null,
      writesBlocked: true,
      showTrialCountdown: false,
      showExpiredGate: status === "expired",
    };
  }

  if (status === "trial") {
    if (!snapshot.trialEndsAt) {
      return {
        phase: "trial_pending_start",
        planId: snapshot.planId,
        planName: snapshot.planName,
        status,
        trialEndsAt: null,
        periodRemaining: null,
        writesBlocked: false,
        showTrialCountdown: true,
        showExpiredGate: false,
      };
    }
    return {
      phase: "trialing",
      planId: snapshot.planId,
      planName: snapshot.planName,
      status,
      trialEndsAt: snapshot.trialEndsAt,
      periodRemaining,
      writesBlocked: false,
      showTrialCountdown: true,
      showExpiredGate: false,
    };
  }

  return {
    phase: "active",
    planId: snapshot.planId,
    planName: snapshot.planName,
    status,
    trialEndsAt: snapshot.trialEndsAt,
    periodRemaining,
    writesBlocked: false,
    showTrialCountdown: false,
    showExpiredGate: false,
  };
}

export function subscriptionWritesBlockedMessage(planName: string): string {
  return `Your ${planName} trial has ended. Upgrade to a paid plan to keep editing data. Your existing records are safe and will unlock after upgrade.`;
}
