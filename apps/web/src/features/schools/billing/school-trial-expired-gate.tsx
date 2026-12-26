"use client";

import { useActionState, useCallback, useEffect, useState } from "react";

import { AppDialog, DialogField, DialogTextarea } from "@/components/ui/dialog";
import { LoadingSubmitButton } from "@/components/ui/submit-button";
import type { PublicMarketingPlanCard } from "@/features/marketing/load-public-pricing";
import { submitSchoolTrialSupportFromForm } from "@/features/schools/billing/trial-support-action";
import { TrialGatePlanPicker } from "@/features/schools/billing/trial-gate-plan-picker";
import type { SchoolSubscriptionAccess } from "@/features/schools/billing/subscription-access.shared";
import { initialSubmitMarketingLeadState } from "@/features/marketing-inbound/types";

type GateStep = "main" | "plans" | "plan-success" | "support" | "support-success";

type Props = {
  schoolId: string;
  access: SchoolSubscriptionAccess | null;
  showBlockingModal: boolean;
  plans: PublicMarketingPlanCard[];
  currentPlanId: string;
  hasPendingPlanRequest: boolean;
  defaultContactName: string;
  defaultContactEmail: string;
  children: React.ReactNode;
};

export function SchoolTrialExpiredGate({
  schoolId,
  access,
  showBlockingModal,
  plans,
  currentPlanId,
  hasPendingPlanRequest,
  defaultContactName,
  defaultContactEmail,
  children,
}: Props) {
  const blocked = showBlockingModal && access?.showExpiredGate;
  const [step, setStep] = useState<GateStep>("main");
  const [supportState, supportAction, supportPending] = useActionState(submitSchoolTrialSupportFromForm, initialSubmitMarketingLeadState);
  const onPlanSubmitted = useCallback(() => setStep("plan-success"), []);

  useEffect(() => {
    if (supportState.success) {
      setStep("support-success");
    }
  }, [supportState.success]);

  useEffect(() => {
    if (!blocked) {
      setStep("main");
    }
  }, [blocked]);

  return (
    <div className="relative">
      <div className={blocked ? "pointer-events-none select-none blur-sm" : undefined} aria-hidden={blocked ? true : undefined}>
        {children}
      </div>

      {blocked && access ? (
        <>
          <div className="fixed inset-0 z-[100] bg-ink/40 backdrop-blur-sm" aria-hidden />

          {step === "main" ? (
            <div
              className="fixed inset-0 z-[101] flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-labelledby="trial-expired-title"
            >
              <div className="w-full max-w-md rounded-2xl border border-line bg-paper-elevated p-6 shadow-xl">
                <h2 id="trial-expired-title" className="text-lg font-semibold text-ink">
                  Trial ended
                </h2>
                <p className="mt-2 text-sm text-muted">
                  Your {access.planName} trial has finished. You can still view your school data, but changes stay paused until a plan is approved or
                  renewed. Nothing has been deleted.
                </p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => setStep("plans")}
                    className="inline-flex flex-1 items-center justify-center rounded-md bg-teal px-4 py-2.5 text-sm font-medium text-white"
                  >
                    Purchase / upgrade plan
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep("support")}
                    className="inline-flex flex-1 items-center justify-center rounded-md border border-line bg-paper px-4 py-2.5 text-sm font-medium text-ink hover:bg-paper-elevated"
                  >
                    Request support
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {step === "plans" ? (
            <AppDialog
              open
              onClose={() => setStep("main")}
              title="Choose a plan"
              description="Submit a request for renewal or upgrade. Your school stays read-only until the platform team approves the change."
              size="lg"
              footer={null}
            >
              <TrialGatePlanPicker
                schoolId={schoolId}
                currentPlanId={currentPlanId}
                plans={plans}
                hasPendingPlanRequest={hasPendingPlanRequest}
                onSubmitted={onPlanSubmitted}
              />
            </AppDialog>
          ) : null}

          {step === "plan-success" ? (
            <div className="fixed inset-0 z-[101] flex items-center justify-center p-4" role="dialog" aria-modal="true">
              <div className="w-full max-w-md rounded-2xl border border-line bg-paper-elevated p-6 shadow-xl">
                <h2 className="text-lg font-semibold text-ink">Request submitted</h2>
                <p className="mt-2 text-sm text-muted" role="status">
                  Your plan renewal or upgrade request has been submitted. The ILMOFAHM team will review it and activate your subscription when
                  approved. You can keep viewing your data meanwhile.
                </p>
                <button
                  type="button"
                  onClick={() => setStep("main")}
                  className="mt-6 w-full rounded-md bg-teal px-4 py-2.5 text-sm font-medium text-white"
                >
                  Done
                </button>
              </div>
            </div>
          ) : null}

          {step === "support" ? (
            <AppDialog
              open
              onClose={() => setStep("main")}
              title="Send a message"
              description="Contact our support team about billing or your trial. We will follow up by email."
              size="md"
              footer={null}
            >
              <form action={supportAction} className="space-y-4">
                <input type="hidden" name="school_id" value={schoolId} />
                <div className="hidden" aria-hidden>
                  <input name="website" type="text" tabIndex={-1} autoComplete="off" />
                </div>
                {supportState.error ? (
                  <p role="alert" className="text-sm text-red-700">
                    {supportState.error}
                  </p>
                ) : null}
                <DialogField id="trial-support-name" name="name" label="Name" required defaultValue={defaultContactName} />
                <DialogField id="trial-support-email" name="email" label="Email" type="email" required defaultValue={defaultContactEmail} />
                <DialogField id="trial-support-subject" name="subject" label="Subject" defaultValue="Trial / billing support" />
                <DialogTextarea id="trial-support-message" name="message" label="Message" required rows={4} placeholder="How can we help?" />
                <p className="text-xs text-muted">At least 10 characters.</p>
                <LoadingSubmitButton
                  pending={supportPending}
                  className="w-full rounded-md bg-teal px-4 py-2 text-sm font-medium text-white"
                  pendingLabel="Sending…"
                >
                  Send message
                </LoadingSubmitButton>
              </form>
            </AppDialog>
          ) : null}

          {step === "support-success" ? (
            <div className="fixed inset-0 z-[101] flex items-center justify-center p-4" role="dialog" aria-modal="true">
              <div className="w-full max-w-md rounded-2xl border border-line bg-paper-elevated p-6 shadow-xl">
                <h2 className="text-lg font-semibold text-ink">Message sent</h2>
                <p className="mt-2 text-sm text-muted" role="status">
                  {typeof supportState.success === "string"
                    ? supportState.success
                    : "Your support message has been received. We will respond by email."}
                </p>
                <button
                  type="button"
                  onClick={() => setStep("main")}
                  className="mt-6 w-full rounded-md bg-teal px-4 py-2.5 text-sm font-medium text-white"
                >
                  Done
                </button>
              </div>
            </div>
          ) : null}
        </>
      ) : null}

      {!showBlockingModal && access?.showExpiredGate ? (
        <p role="status" className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          This school&apos;s trial has ended. Contact your school owner or admin to upgrade the plan.
        </p>
      ) : null}
    </div>
  );
}
