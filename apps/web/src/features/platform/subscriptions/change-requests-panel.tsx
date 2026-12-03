"use client";

import { useActionState } from "react";

import {
  reviewPlanChangeRequestAction,
  type SubscriptionActionState,
} from "@/features/platform/subscriptions/actions";
import type { PlatformPlanChangeRequestRow } from "@/features/platform/subscriptions/change-request-queries";

const initial: SubscriptionActionState = { error: null, success: null };

type Props = {
  requests: PlatformPlanChangeRequestRow[];
  canManage: boolean;
};

export function PlatformPlanChangeRequestsPanel({
  requests,
  canManage,
}: Props) {
  const [state, action, pending] = useActionState(
    reviewPlanChangeRequestAction,
    initial,
  );

  if (requests.length === 0) {
    return null;
  }

  return (
    <section className="mb-8 rounded-2xl border border-amber-200 bg-amber-50/80 p-5">
      <h2 className="text-sm font-semibold tracking-wide text-amber-950 uppercase">
        Pending plan change requests
      </h2>
      <p className="mt-1 text-sm text-amber-900/80">
        School owners/admins requested these changes. Approving applies the plan
        or cancellation immediately.
      </p>
      {state.error ? (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p role="status" className="mt-3 text-sm text-teal">
          {state.success}
        </p>
      ) : null}
      <ul className="mt-4 space-y-4">
        {requests.map((req) => (
          <li
            key={req.id}
            className="rounded-xl border border-amber-200 bg-paper-elevated px-4 py-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium text-ink">{req.schoolName}</p>
                <p className="text-sm text-muted">
                  {req.requestType}
                  {req.fromPlanId ? ` · from ${req.fromPlanId}` : ""}
                  {req.targetPlanId ? ` → ${req.targetPlanId}` : ""}
                </p>
                <p className="text-xs text-muted">
                  {new Date(req.createdAt).toLocaleString()}
                </p>
                {req.message ? (
                  <p className="mt-2 text-sm text-ink-soft">{req.message}</p>
                ) : null}
              </div>
              {canManage ? (
                <div className="flex flex-wrap gap-2">
                  <form action={action}>
                    <input type="hidden" name="request_id" value={req.id} />
                    <input type="hidden" name="decision" value="approve" />
                    <button
                      type="submit"
                      disabled={pending}
                      className="rounded-md bg-teal px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
                    >
                      Approve
                    </button>
                  </form>
                  <form
                    action={action}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <input type="hidden" name="request_id" value={req.id} />
                    <input type="hidden" name="decision" value="reject" />
                    <input
                      type="text"
                      name="review_notes"
                      placeholder="Reject note"
                      className="rounded-md border border-line bg-paper px-2 py-1.5 text-sm text-ink"
                    />
                    <button
                      type="submit"
                      disabled={pending}
                      className="rounded-md border border-line px-3 py-1.5 text-sm font-medium text-ink disabled:opacity-60"
                    >
                      Reject
                    </button>
                  </form>
                </div>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
