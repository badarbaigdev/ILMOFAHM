"use client";

import { useActionState } from "react";

import {
  requestSchoolPlanChangeAction,
  withdrawSchoolPlanChangeAction,
  type SchoolBillingActionState,
} from "@/features/schools/billing/actions";
import type {
  PublicPlanOption,
  SchoolPlanChangeRequestRow,
  SchoolPlanSnapshot,
} from "@/features/schools/billing/queries";
import { StatusBadge } from "@/features/schools/ui/data-table";
import { classifyPlanChange, isPlanId } from "@/features/billing/plan-catalog";
import { formatModuleEntitlementLines } from "@/features/schools/billing/entitlements";
import { PlanUpgradeRequestForm } from "@/features/schools/billing/plan-upgrade-request-form";

const initial: SchoolBillingActionState = { error: null, success: null };

type Props = {
  schoolId: string;
  schoolName: string;
  canManage: boolean;
  current: SchoolPlanSnapshot | null;
  plans: PublicPlanOption[];
  requests: SchoolPlanChangeRequestRow[];
};

function entitlementLines(ent: Record<string, unknown>): string[] {
  const lines: string[] = [];
  const maxStudents = ent.max_students;
  const maxStaff = ent.max_staff;
  const campusLimit = ent.campus_limit;
  if (maxStudents == null) lines.push("Students: negotiated");
  else
    lines.push(
      `Students: up to ${Number(maxStudents).toLocaleString("en-US")}`,
    );
  if (maxStaff == null) lines.push("Staff: negotiated");
  else lines.push(`Staff: up to ${Number(maxStaff).toLocaleString("en-US")}`);
  if (campusLimit == null) lines.push("Campuses: negotiated");
  else lines.push(`Campuses: up to ${Number(campusLimit)}`);
  return lines;
}

export function SchoolBillingPanel({
  schoolId,
  schoolName,
  canManage,
  current,
  plans,
  requests,
}: Props) {
  const [requestState, requestAction, requestPending] = useActionState(
    requestSchoolPlanChangeAction,
    initial,
  );
  const [withdrawState, withdrawAction, withdrawPending] = useActionState(
    withdrawSchoolPlanChangeAction,
    initial,
  );

  const pending = requests.find((r) => r.status === "pending") ?? null;
  const currentPlanId = current?.planId ?? "";
  const canRequestChanges = Boolean(
    canManage && current?.subscriptionId && !pending,
  );

  const upgradePlans = plans.filter((p) => {
    if (!currentPlanId) return p.id !== "demo";
    if (p.id === currentPlanId) return false;
    if (!isPlanId(currentPlanId) || !isPlanId(p.id)) return true;
    return classifyPlanChange(currentPlanId, p.id) === "upgrade";
  });

  const downgradePlans = plans.filter((p) => {
    if (!currentPlanId) return false;
    if (p.id === currentPlanId) return false;
    if (!isPlanId(currentPlanId) || !isPlanId(p.id)) return true;
    return classifyPlanChange(currentPlanId, p.id) === "downgrade";
  });

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-line bg-paper-elevated p-5">
        <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">
          Current plan
        </h2>
        <p className="mt-1 text-sm text-muted">{schoolName}</p>
        {current ? (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-2xl font-semibold tracking-tight text-ink">
                {current.planName}
              </p>
              <StatusBadge status={current.status} />
            </div>
            <ul className="space-y-1 text-sm text-ink-soft">
              {entitlementLines(current.entitlements).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {formatModuleEntitlementLines(current.entitlements).length > 0 ? (
              <div className="mt-3">
                <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                  Enabled modules
                </p>
                <ul className="mt-1 flex flex-wrap gap-1.5">
                  {formatModuleEntitlementLines(current.entitlements).map(
                    (label) => (
                      <li
                        key={label}
                        className="rounded-full border border-line bg-paper px-2 py-0.5 text-xs text-ink"
                      >
                        {label}
                      </li>
                    ),
                  )}
                </ul>
              </div>
            ) : null}
            {current.isDefaultAssigned ? (
              <p className="mt-2 text-xs text-muted">
                Default institution plan — every registered school starts on{" "}
                {current.planName} until you upgrade.
              </p>
            ) : null}
            {current.highlights.length > 0 ? (
              <ul className="mt-3 space-y-1 text-sm text-muted">
                {current.highlights.map((h) => (
                  <li key={h}>— {h}</li>
                ))}
              </ul>
            ) : null}
            <p className="text-xs text-muted">
              Started {new Date(current.startsAt).toLocaleDateString()}
              {current.trialEndsAt
                ? ` · trial ends ${new Date(current.trialEndsAt).toLocaleDateString()}`
                : ""}
              {current.renewalAt
                ? ` · renewal ${new Date(current.renewalAt).toLocaleDateString()}`
                : ""}
            </p>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">
            No current SaaS subscription is attached yet. Owners and admins can
            refresh this page to attach the default Basic plan automatically.
          </p>
        )}
      </section>

      {requestState.error || withdrawState.error ? (
        <p role="alert" className="text-sm text-red-700">
          {requestState.error || withdrawState.error}
        </p>
      ) : null}
      {requestState.success || withdrawState.success ? (
        <p role="status" className="text-sm text-teal">
          {requestState.success || withdrawState.success}
        </p>
      ) : null}

      {pending ? (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="text-sm font-semibold tracking-wide text-amber-950 uppercase">
            Pending request
          </h2>
          <p className="mt-2 text-sm text-amber-950">
            {pending.requestType}{" "}
            {pending.targetPlanId ? `→ ${pending.targetPlanId}` : ""} ·
            submitted {new Date(pending.createdAt).toLocaleString()}
          </p>
          {pending.message ? (
            <p className="mt-2 text-sm text-amber-900/80">{pending.message}</p>
          ) : null}
          {canManage ? (
            <form action={withdrawAction} className="mt-4">
              <input type="hidden" name="school_id" value={schoolId} />
              <input type="hidden" name="request_id" value={pending.id} />
              <button
                type="submit"
                disabled={withdrawPending}
                className="rounded-md border border-amber-300 bg-paper px-3 py-2 text-sm font-medium text-ink disabled:opacity-60"
              >
                {withdrawPending ? "Withdrawing…" : "Withdraw request"}
              </button>
            </form>
          ) : null}
        </section>
      ) : null}

      {canRequestChanges ? (
        <section className="space-y-6">
          <div className="rounded-2xl border border-line bg-paper-elevated p-5">
            <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">
              Request upgrade
            </h2>
            <p className="mt-1 text-sm text-muted">
              Platform operators approve changes manually. Your plan stays the
              same until approved.
            </p>
            {upgradePlans.length === 0 ? (
              <p className="mt-4 text-sm text-muted">
                You are already on the highest public tier (or Custom). Contact
                sales for further options.
              </p>
            ) : (
              <PlanUpgradeRequestForm
                schoolId={schoolId}
                currentPlanId={currentPlanId}
                plans={upgradePlans}
                formAction={requestAction}
                pending={requestPending}
                submitLabel="Request upgrade"
              />
            )}
          </div>

          <div className="rounded-2xl border border-line bg-paper-elevated p-5">
            <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">
              Request downgrade
            </h2>
            {downgradePlans.length === 0 ? (
              <p className="mt-4 text-sm text-muted">
                No lower public plans are available from your current tier.
              </p>
            ) : (
              <form action={requestAction} className="mt-4 space-y-3">
                <input type="hidden" name="school_id" value={schoolId} />
                <input
                  type="hidden"
                  name="current_plan_id"
                  value={currentPlanId}
                />
                <input type="hidden" name="request_type" value="downgrade" />
                <label className="block text-sm">
                  <span className="font-medium text-ink">Target plan</span>
                  <select
                    name="target_plan_id"
                    required
                    className="mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-ink"
                    defaultValue=""
                  >
                    <option value="" disabled>
                      Select plan
                    </option>
                    {downgradePlans.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">
                  <span className="font-medium text-ink">
                    Note{" "}
                    <span className="font-normal text-muted">(optional)</span>
                  </span>
                  <textarea
                    name="message"
                    rows={3}
                    className="mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-ink"
                  />
                </label>
                <button
                  type="submit"
                  disabled={requestPending}
                  className="rounded-md border border-line px-4 py-2 text-sm font-medium text-ink disabled:opacity-60"
                >
                  {requestPending ? "Submitting…" : "Request downgrade"}
                </button>
              </form>
            )}
          </div>

          <div className="rounded-2xl border border-line bg-paper-elevated p-5">
            <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">
              Request cancellation
            </h2>
            <p className="mt-1 text-sm text-muted">
              Asks platform operators to cancel the current SaaS subscription.
              Student fee records inside the school are separate.
            </p>
            <form action={requestAction} className="mt-4 space-y-3">
              <input type="hidden" name="school_id" value={schoolId} />
              <input
                type="hidden"
                name="current_plan_id"
                value={currentPlanId}
              />
              <input type="hidden" name="request_type" value="cancel" />
              <input type="hidden" name="target_plan_id" value="" />
              <label className="block text-sm">
                <span className="font-medium text-ink">
                  Reason{" "}
                  <span className="font-normal text-muted">(optional)</span>
                </span>
                <textarea
                  name="message"
                  rows={3}
                  className="mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-ink"
                />
              </label>
              <button
                type="submit"
                disabled={requestPending}
                className="rounded-md border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-900 disabled:opacity-60"
              >
                {requestPending ? "Submitting…" : "Request cancellation"}
              </button>
            </form>
          </div>
        </section>
      ) : null}

      {canManage && current && !current.subscriptionId ? (
        <p className="text-sm text-amber-900" role="status">
          Plan change requests unlock once the default subscription is saved on
          the server. Run pending database migrations, then refresh this page.
        </p>
      ) : null}

      {!canManage ? (
        <p className="text-sm text-muted">
          Only school owners and admins can request plan changes.
        </p>
      ) : null}

      <section>
        <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">
          Recent requests
        </h2>
        {requests.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No plan change requests yet.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-line/70 rounded-2xl border border-line bg-paper-elevated">
            {requests.map((req) => (
              <li
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-medium text-ink">
                    {req.requestType}
                    {req.targetPlanId ? ` → ${req.targetPlanId}` : ""}
                  </p>
                  <p className="text-xs text-muted">
                    {new Date(req.createdAt).toLocaleString()}
                  </p>
                </div>
                <StatusBadge status={req.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
