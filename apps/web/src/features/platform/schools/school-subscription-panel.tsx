"use client";

import Link from "next/link";
import { useActionState } from "react";

import { DialogField, DialogSelect, FormDialog } from "@/components/ui/dialog";
import { useActionDialog } from "@/components/ui/use-action-dialog";
import {
  assignSchoolSubscriptionAction,
  reviewPlanChangeRequestAction,
  setSubscriptionStatusAction,
  type SubscriptionActionState,
} from "@/features/platform/subscriptions/actions";
import type { PlatformPlanChangeRequestRow } from "@/features/platform/subscriptions/change-request-queries";
import type { SchoolSubscriptionRow, SubscriptionPlanRow } from "@/features/platform/subscriptions/queries";
import { StatusBadge } from "@/features/schools/ui/data-table";

const initial: SubscriptionActionState = { error: null, success: null };

const STATUS_OPTIONS = [
  { value: "trial", label: "Trial" },
  { value: "active", label: "Active" },
  { value: "past_due", label: "Past due" },
  { value: "grace", label: "Grace" },
  { value: "suspended", label: "Suspended" },
  { value: "cancelled", label: "Cancelled" },
  { value: "expired", label: "Expired" },
];

type Props = {
  schoolId: string;
  schoolName: string;
  subscription: SchoolSubscriptionRow | null;
  plans: SubscriptionPlanRow[];
  pendingRequests: PlatformPlanChangeRequestRow[];
};

export function PlatformSchoolSubscriptionPanel({ schoolId, schoolName, subscription, plans, pendingRequests }: Props) {
  const [assignState, assignAction, assignPending] = useActionState(assignSchoolSubscriptionAction, initial);
  const [statusState, statusAction, statusPending] = useActionState(setSubscriptionStatusAction, initial);
  const [reviewState, reviewAction, reviewPending] = useActionState(reviewPlanChangeRequestAction, initial);
  const assignDialog = useActionDialog(assignState);
  const statusDialog = useActionDialog(statusState);

  const feedback = assignState.success || statusState.success || reviewState.success;
  const feedbackError = assignState.error || statusState.error || reviewState.error;

  return (
    <section className="rounded-2xl border border-line bg-paper-elevated p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">Subscription &amp; plan</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Start, stop, renew, or change the plan for {schoolName}. School upgrade requests appear below and on{" "}
            <Link href="/platform/subscriptions" className="text-ink underline-offset-2 hover:underline">
              Subscriptions
            </Link>
            .
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={assignDialog.openDialog} className="rounded-md bg-teal px-3 py-2 text-sm font-medium text-white">
            Assign / replace plan
          </button>
          {subscription ? (
            <button
              type="button"
              onClick={statusDialog.openDialog}
              className="rounded-md border border-line bg-paper px-3 py-2 text-sm font-medium text-ink"
            >
              Change status
            </button>
          ) : null}
        </div>
      </div>

      {feedback ? (
        <p role="status" className="mt-3 text-sm text-teal">
          {feedback}
        </p>
      ) : null}
      {feedbackError ? (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {feedbackError}
        </p>
      ) : null}

      {subscription ? (
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">Plan</dt>
            <dd className="font-medium text-ink">
              {subscription.planName} ({subscription.planId})
            </dd>
          </div>
          <div>
            <dt className="text-muted">Status</dt>
            <dd>
              <StatusBadge status={subscription.status} />
            </dd>
          </div>
          <div>
            <dt className="text-muted">Trial ends</dt>
            <dd className="text-ink">{subscription.trialEndsAt ? new Date(subscription.trialEndsAt).toLocaleString() : "—"}</dd>
          </div>
          <div>
            <dt className="text-muted">Renewal</dt>
            <dd className="text-ink">{subscription.renewalAt ? new Date(subscription.renewalAt).toLocaleString() : "—"}</dd>
          </div>
        </dl>
      ) : (
        <p className="mt-4 text-sm text-muted">No current subscription row for this school.</p>
      )}

      {pendingRequests.length > 0 ? (
        <ul className="mt-6 space-y-3">
          <li className="text-xs font-semibold tracking-wide text-muted uppercase">Pending school requests</li>
          {pendingRequests.map((req) => (
            <li key={req.id} className="rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2">
              <p className="text-sm font-medium text-ink">
                {req.requestType}
                {req.fromPlanId ? ` · ${req.fromPlanId}` : ""}
                {req.targetPlanId ? ` → ${req.targetPlanId}` : ""}
              </p>
              {req.message ? <p className="mt-1 text-xs text-muted">{req.message}</p> : null}
              <div className="mt-2 flex flex-wrap gap-2">
                <form action={reviewAction}>
                  <input type="hidden" name="request_id" value={req.id} />
                  <input type="hidden" name="decision" value="approve" />
                  <button
                    type="submit"
                    disabled={reviewPending}
                    className="rounded-md bg-teal px-2 py-1 text-xs font-medium text-white disabled:opacity-60"
                  >
                    Approve
                  </button>
                </form>
                <form action={reviewAction} className="flex items-center gap-2">
                  <input type="hidden" name="request_id" value={req.id} />
                  <input type="hidden" name="decision" value="reject" />
                  <input type="text" name="review_notes" placeholder="Reject note" className="rounded border border-line px-2 py-1 text-xs" />
                  <button
                    type="submit"
                    disabled={reviewPending}
                    className="rounded-md border border-line px-2 py-1 text-xs font-medium disabled:opacity-60"
                  >
                    Reject
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <FormDialog
        open={assignDialog.open}
        onClose={assignDialog.closeDialog}
        title="Assign or replace subscription"
        description={`Set the current plan for ${schoolName}. Previous current rows become historical.`}
        submitLabel="Assign subscription"
        formAction={assignAction}
        busy={assignPending}
        dirty={assignDialog.dirty}
        onDirtyChange={assignDialog.setDirty}
        error={assignState.error}
      >
        <input type="hidden" name="school_id" value={schoolId} />
        <DialogSelect
          id={`assign-plan-${schoolId}`}
          name="plan_id"
          label="Plan"
          required
          defaultValue={subscription?.planId ?? "basic"}
          options={plans.filter((p) => p.isActive).map((p) => ({ value: p.id, label: p.name }))}
        />
        <DialogSelect id={`assign-status-${schoolId}`} name="status" label="Status" required defaultValue="active" options={STATUS_OPTIONS} />
        <DialogField id={`assign-notes-${schoolId}`} name="notes" label="Notes" />
      </FormDialog>

      {subscription ? (
        <FormDialog
          open={statusDialog.open}
          onClose={statusDialog.closeDialog}
          title="Update subscription status"
          description={`Pause or reactivate access for ${schoolName} without changing the plan tier.`}
          submitLabel="Save status"
          formAction={statusAction}
          busy={statusPending}
          dirty={statusDialog.dirty}
          onDirtyChange={statusDialog.setDirty}
          error={statusState.error}
        >
          <input type="hidden" name="subscription_id" value={subscription.id} />
          <DialogSelect
            id={`sub-status-${subscription.id}`}
            name="status"
            label="Status"
            required
            defaultValue={subscription.status}
            options={STATUS_OPTIONS}
          />
          <DialogField id={`sub-status-notes-${subscription.id}`} name="notes" label="Notes (optional)" />
        </FormDialog>
      ) : null}
    </section>
  );
}
