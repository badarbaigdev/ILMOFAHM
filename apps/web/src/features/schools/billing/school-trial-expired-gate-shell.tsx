import type { PublicMarketingPlanCard } from "@/features/marketing/load-public-pricing";
import { getCurrentSchoolSubscription, listActivePublicPlans, listSchoolPlanChangeRequests } from "@/features/schools/billing/queries";
import { buildSchoolBillingPlanCards } from "@/features/schools/billing/public-plan-cards";
import type { SchoolSubscriptionAccess } from "@/features/schools/billing/subscription-access.shared";
import { SchoolTrialExpiredGate } from "@/features/schools/billing/school-trial-expired-gate";
import { getRequestSupabase, getRequestUser } from "@/lib/supabase/request-session";

type Props = {
  schoolId: string;
  access: SchoolSubscriptionAccess;
  showBlockingModal: boolean;
  children: React.ReactNode;
};

export async function SchoolTrialExpiredGateShell({ schoolId, access, showBlockingModal, children }: Props) {
  let plans: PublicMarketingPlanCard[] = [];
  let currentPlanId = access.planId;
  let hasPendingPlanRequest = false;
  let defaultName = "";
  let defaultEmail = "";

  if (showBlockingModal && access.showExpiredGate) {
    try {
      const supabase = await getRequestSupabase();
      const user = await getRequestUser();
      const [publicPlans, current, requests, profileRes] = await Promise.all([
        listActivePublicPlans(supabase),
        getCurrentSchoolSubscription(supabase, schoolId),
        listSchoolPlanChangeRequests(supabase, schoolId),
        supabase
          .from("profiles")
          .select("full_name")
          .eq("id", user?.id ?? "")
          .maybeSingle(),
      ]);
      plans = buildSchoolBillingPlanCards(publicPlans);
      currentPlanId = current?.planId ?? access.planId;
      hasPendingPlanRequest = requests.some((r) => r.status === "pending");
      defaultName = String(profileRes.data?.full_name ?? "").trim();
      defaultEmail = user?.email ?? "";
    } catch {
      plans = [];
    }
  }

  return (
    <SchoolTrialExpiredGate
      schoolId={schoolId}
      access={access}
      showBlockingModal={showBlockingModal}
      plans={plans}
      currentPlanId={currentPlanId}
      hasPendingPlanRequest={hasPendingPlanRequest}
      defaultContactName={defaultName}
      defaultContactEmail={defaultEmail}
    >
      {children}
    </SchoolTrialExpiredGate>
  );
}
