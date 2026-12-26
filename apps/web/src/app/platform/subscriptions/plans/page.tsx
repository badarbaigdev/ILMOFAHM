import Link from "next/link";

import { requirePlatformOperatorPage } from "@/features/platform/operator/require-operator";
import { PlatformSubscriptionsTable } from "@/features/platform/ui/platform-lists";
import { listSchoolSubscriptions, listSubscriptionPlans } from "@/features/platform/subscriptions/queries";

export default async function PlatformSubscriptionsByPlanPage() {
  const { supabase } = await requirePlatformOperatorPage("platform.subscriptions.read");

  let plans;
  let subscriptions;
  try {
    [plans, subscriptions] = await Promise.all([
      listSubscriptionPlans(supabase),
      listSchoolSubscriptions(supabase, { currentOnly: true, status: "all" }),
    ]);
  } catch {
    return (
      <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Schools by plan</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load data.
        </p>
      </main>
    );
  }

  const activePlans = plans.filter((p) => p.isActive);

  return (
    <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
      <p className="text-sm text-muted">
        <Link href="/platform/subscriptions" className="text-ink underline-offset-2 hover:underline">
          Subscriptions
        </Link>
        <span className="mx-1.5 text-line">/</span>
        By plan
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Schools by plan</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Every current subscription grouped by catalog plan. Open a school to assign, suspend, or approve renewal requests.
      </p>

      <div className="mt-10 space-y-10">
        {activePlans.map((plan) => {
          const rows = subscriptions.filter((s) => s.planId === plan.id);
          return (
            <section key={plan.id} aria-labelledby={`plan-${plan.id}-heading`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id={`plan-${plan.id}-heading`} className="text-lg font-semibold text-ink">
                  {plan.name}
                </h2>
                <p className="text-sm text-muted">
                  {rows.length} school{rows.length === 1 ? "" : "s"}
                </p>
              </div>
              <p className="mt-1 text-sm text-muted">{plan.summary}</p>
              <div className="mt-4">
                <PlatformSubscriptionsTable subscriptions={rows} />
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
