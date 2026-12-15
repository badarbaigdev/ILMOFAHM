"use client";

import { useState } from "react";

import type { PublicPlanOption } from "@/features/schools/billing/queries";
import { CustomPlanModulesField } from "@/features/schools/billing/custom-plan-modules-field";

type Props = {
  schoolId: string;
  currentPlanId: string;
  plans: PublicPlanOption[];
  formAction: (formData: FormData) => void;
  pending: boolean;
  submitLabel: string;
};

export function PlanUpgradeRequestForm({
  schoolId,
  currentPlanId,
  plans,
  formAction,
  pending,
  submitLabel,
}: Props) {
  const [targetPlanId, setTargetPlanId] = useState("");

  return (
    <form action={formAction} className="mt-4 space-y-3">
      <input type="hidden" name="school_id" value={schoolId} />
      <input type="hidden" name="current_plan_id" value={currentPlanId} />
      <input type="hidden" name="request_type" value="upgrade" />
      <label className="block text-sm">
        <span className="font-medium text-ink">Target plan</span>
        <select
          name="target_plan_id"
          required
          className="mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-ink"
          value={targetPlanId}
          onChange={(e) => setTargetPlanId(e.target.value)}
        >
          <option value="" disabled>
            Select plan
          </option>
          {plans.map((plan) => (
            <option key={plan.id} value={plan.id}>
              {plan.name}
            </option>
          ))}
        </select>
      </label>
      <CustomPlanModulesField visible={targetPlanId === "custom"} />
      <label className="block text-sm">
        <span className="font-medium text-ink">
          Note <span className="font-normal text-muted">(optional)</span>
        </span>
        <textarea
          name="message"
          rows={3}
          className="mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-ink"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {pending ? "Submitting…" : submitLabel}
      </button>
    </form>
  );
}
