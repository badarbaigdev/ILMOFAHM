import Link from "next/link";

import type { SchoolSubscriptionAccess } from "@/features/schools/billing/subscription-access.shared";
import { formatSubscriptionPeriodRemaining } from "@/features/schools/billing/subscription-period";

type Props = {
  schoolId: string;
  access: SchoolSubscriptionAccess;
};

export function SchoolTrialCountdownBanner({ schoolId, access }: Props) {
  if (!access.showTrialCountdown) return null;

  const billingHref = `/school/billing?school=${schoolId}`;
  const label = access.planName === "Basic" || access.planName === "Premium" ? access.planName : access.planId;

  if (access.phase === "trial_pending_start") {
    return (
      <div
        role="status"
        className="mb-6 rounded-2xl border border-teal/30 bg-teal/5 px-4 py-3 text-sm text-teal-950 sm:flex sm:items-center sm:justify-between sm:gap-4"
      >
        <p>
          <span className="font-semibold">Trial period</span> — Your {label} trial starts now and runs for 15 days with full plan features.
        </p>
        <Link href={billingHref} className="mt-2 inline-flex shrink-0 font-medium text-teal underline-offset-2 hover:underline sm:mt-0">
          View plans
        </Link>
      </div>
    );
  }

  if (access.phase === "trialing" && access.periodRemaining) {
    return (
      <div
        role="status"
        className="mb-6 rounded-2xl border border-teal/30 bg-teal/5 px-4 py-3 text-sm text-teal-950 sm:flex sm:items-center sm:justify-between sm:gap-4"
      >
        <p>
          <span className="font-semibold">Trial period</span> — {formatSubscriptionPeriodRemaining(access.periodRemaining)} on {label}. Your data is
          saved if you upgrade before or after trial ends.
        </p>
        <Link href={billingHref} className="mt-2 inline-flex shrink-0 font-medium text-teal underline-offset-2 hover:underline sm:mt-0">
          View plans &amp; upgrade
        </Link>
      </div>
    );
  }

  return null;
}
