import Link from "next/link";
import { notFound } from "next/navigation";

import { formatSchoolOwnerLoginEmail } from "@/features/school-applications/provision-slug";
import { requirePlatformOperatorPage } from "@/features/platform/operator/require-operator";
import { listPasswordRecoveryRequests } from "@/features/platform/password-recovery/queries";
import { PasswordRecoveryPanel } from "@/features/platform/password-recovery/recovery-panel";
import { PlatformSchoolAdminPanel } from "@/features/platform/schools/school-admin-panel";
import { PlatformSchoolSubscriptionPanel } from "@/features/platform/schools/school-subscription-panel";
import { listPendingPlanChangeRequestsForSchool } from "@/features/platform/subscriptions/change-request-queries";
import { listSchoolSubscriptions, listSubscriptionPlans } from "@/features/platform/subscriptions/queries";
import { getActiveSchoolSupportSession } from "@/features/platform/schools/support";
import { ReissueActivationLinkPanel } from "@/features/schools/invitations/share-activation-link";
import { listPendingSchoolInvitations, listSchoolMembers } from "@/features/schools/members/queries";
import { getSchoolProvisioningSnapshot } from "@/features/schools/platform-queries";
import { StatusBadge } from "@/features/schools/ui/data-table";
import { createServiceSupabaseClient } from "@/lib/supabase/admin";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function PlatformSchoolDetailPage({ params }: PageProps) {
  const { id: schoolId } = await params;
  const { supabase, user } = await requirePlatformOperatorPage("platform.schools.read");

  const snapshot = await getSchoolProvisioningSnapshot(supabase, schoolId);
  if (!snapshot) {
    notFound();
  }

  const { data: linkedApplication } = await supabase
    .from("school_applications")
    .select("id, status, applicant_email")
    .eq("provisioned_school_id", schoolId)
    .maybeSingle();

  const ownerLoginEmail =
    snapshot.invitationEmail?.trim() || (snapshot.schoolSlug ? formatSchoolOwnerLoginEmail(snapshot.schoolSlug, snapshot.institutionType) : "");
  const contactEmail = (linkedApplication?.applicant_email as string | undefined)?.trim() || ownerLoginEmail;

  let members;
  let invitations;
  let activeSupport = null;
  let recoveryRequests: Awaited<ReturnType<typeof listPasswordRecoveryRequests>> = [];
  let subscriptionPanel: {
    subscription: Awaited<ReturnType<typeof listSchoolSubscriptions>>[number] | null;
    plans: Awaited<ReturnType<typeof listSubscriptionPlans>>;
    pendingRequests: Awaited<ReturnType<typeof listPendingPlanChangeRequestsForSchool>>;
  } | null = null;
  try {
    const [membersRes, invitationsRes, activeSupportRes, recoveryRes, subs, plans, pendingReqs] = await Promise.all([
      listSchoolMembers(supabase, schoolId),
      listPendingSchoolInvitations(supabase, schoolId),
      getActiveSchoolSupportSession(supabase, schoolId, user.id),
      listPasswordRecoveryRequests(supabase, { schoolId }).catch(() => []),
      listSchoolSubscriptions(supabase, { currentOnly: true }).catch(() => []),
      listSubscriptionPlans(supabase).catch(() => []),
      listPendingPlanChangeRequestsForSchool(supabase, schoolId).catch(() => []),
    ]);
    members = membersRes;
    invitations = invitationsRes;
    activeSupport = activeSupportRes;
    recoveryRequests = recoveryRes;
    subscriptionPanel = {
      subscription: subs.find((s) => s.schoolId === schoolId) ?? null,
      plans,
      pendingRequests: pendingReqs,
    };
  } catch {
    return (
      <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{snapshot.schoolName}</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load school administrators.
        </p>
      </main>
    );
  }

  // Enrich member emails via privileged Auth lookup (server-only).
  let membersWithEmail = members.map((m) => ({
    ...m,
    email: null as string | null,
  }));
  try {
    const admin = createServiceSupabaseClient();
    membersWithEmail = await Promise.all(
      members.map(async (member) => {
        const { data } = await admin.auth.admin.getUserById(member.userId);
        return {
          ...member,
          email: data.user?.email ?? null,
        };
      }),
    );
  } catch {
    // Fall back without emails if secret key is unavailable in this env.
  }

  return (
    <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
      <p className="text-sm text-muted">
        <Link href="/platform/schools" className="text-ink underline-offset-2 hover:underline">
          Schools
        </Link>
        <span className="mx-1.5 text-line">/</span>
        {snapshot.schoolName}
      </p>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">{snapshot.schoolName}</h1>
          <p className="mt-1 text-sm text-muted">
            <StatusBadge status={snapshot.schoolStatus} />
            {snapshot.schoolSlug ? (
              <>
                <span className="mx-2 text-line">·</span>/{snapshot.schoolSlug}
              </>
            ) : null}
            {snapshot.campusName ? (
              <>
                <span className="mx-2 text-line">·</span>
                {snapshot.campusName}
              </>
            ) : null}
          </p>
          {linkedApplication?.id ? (
            <p className="mt-2 text-sm text-muted">
              <Link href={`/platform/requests/${String(linkedApplication.id)}`} className="font-medium text-ink underline-offset-2 hover:underline">
                Open registration request
              </Link>
              <span className="mx-2 text-line">·</span>
              Accept, reject, or put the application under review from that page.
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted">
              <Link href="/platform/requests" className="font-medium text-ink underline-offset-2 hover:underline">
                Registration requests
              </Link>
            </p>
          )}
        </div>
      </div>

      {subscriptionPanel ? (
        <div className="mt-8">
          <PlatformSchoolSubscriptionPanel
            schoolId={schoolId}
            schoolName={snapshot.schoolName}
            subscription={subscriptionPanel.subscription}
            plans={subscriptionPanel.plans}
            pendingRequests={subscriptionPanel.pendingRequests}
          />
        </div>
      ) : null}

      <div className="mt-8">
        <PlatformSchoolAdminPanel
          schoolId={schoolId}
          schoolName={snapshot.schoolName}
          members={membersWithEmail}
          invitations={invitations}
          activeSupport={activeSupport}
        />
      </div>

      {ownerLoginEmail ? (
        <ReissueActivationLinkPanel
          schoolId={schoolId}
          schoolName={snapshot.schoolName}
          contactEmail={contactEmail}
          ownerLoginEmail={ownerLoginEmail}
          invitationStatus={snapshot.invitationStatus ?? null}
        />
      ) : null}

      <section className="mt-10">
        <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">Password recovery</h2>
        <p className="mt-1 text-sm text-muted">
          School-initiated forgot-password requests appear here and in the{" "}
          <Link href="/platform/password-recovery" className="text-ink underline-offset-2 hover:underline">
            global recovery queue
          </Link>
          . You can also generate a reset link for any member in the table above.
        </p>
        {recoveryRequests.length > 0 ? (
          <div className="mt-4">
            <PasswordRecoveryPanel requests={recoveryRequests} />
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">No recovery requests for this school yet.</p>
        )}
      </section>
    </main>
  );
}
