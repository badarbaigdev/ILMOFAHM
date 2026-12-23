import type { SchoolPlanSnapshot } from "@/features/schools/billing/queries";

export type SubscriptionPeriodRemaining = {
  kind: "trial" | "renewal";
  days: number;
};

export function resolveSubscriptionPeriodRemaining(
  snapshot: Pick<SchoolPlanSnapshot, "status" | "trialEndsAt" | "renewalAt">,
  nowMs = Date.now(),
): SubscriptionPeriodRemaining | null {
  const msPerDay = 86_400_000;

  if (snapshot.trialEndsAt) {
    const end = new Date(snapshot.trialEndsAt).getTime();
    if (Number.isFinite(end) && end > nowMs) {
      const days = Math.max(1, Math.ceil((end - nowMs) / msPerDay));
      return { kind: "trial", days };
    }
  }

  if (snapshot.status === "trial" && snapshot.trialEndsAt) {
    const end = new Date(snapshot.trialEndsAt).getTime();
    if (Number.isFinite(end) && end > nowMs) {
      const days = Math.max(1, Math.ceil((end - nowMs) / msPerDay));
      return { kind: "trial", days };
    }
  }

  if (snapshot.renewalAt) {
    const end = new Date(snapshot.renewalAt).getTime();
    if (Number.isFinite(end) && end > nowMs) {
      const days = Math.max(1, Math.ceil((end - nowMs) / msPerDay));
      return { kind: "renewal", days };
    }
  }

  return null;
}

export function formatSubscriptionPeriodRemaining(remaining: SubscriptionPeriodRemaining): string {
  const unit = remaining.days === 1 ? "day" : "days";
  if (remaining.kind === "trial") {
    return `${remaining.days} ${unit} left in trial`;
  }
  return `${remaining.days} ${unit} until renewal`;
}
