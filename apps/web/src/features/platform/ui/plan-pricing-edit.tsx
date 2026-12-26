"use client";

import { useActionState } from "react";

import { DialogField, FormDialog } from "@/components/ui/dialog";
import { useActionDialog } from "@/components/ui/use-action-dialog";
import type { SubscriptionPlanRow } from "@/features/platform/subscriptions/queries";
import { type UpdatePlanPricingState, updateSubscriptionPlanPricingAction } from "@/features/platform/subscriptions/plan-pricing-actions";

const initialUpdatePlanPricingState: UpdatePlanPricingState = { error: null, success: null };

export function EditPlanPricingButton({ plan }: { plan: SubscriptionPlanRow }) {
  if (!plan.pricingEditable) {
    return null;
  }

  return <EditPlanPricingDialog plan={plan} />;
}

function EditPlanPricingDialog({ plan }: { plan: SubscriptionPlanRow }) {
  const [state, formAction, pending] = useActionState(updateSubscriptionPlanPricingAction, initialUpdatePlanPricingState);
  const dialog = useActionDialog(state);

  return (
    <>
      <button type="button" onClick={dialog.openDialog} className="text-sm font-medium text-teal hover:underline">
        Edit pricing
      </button>
      <FormDialog
        open={dialog.open}
        onClose={dialog.closeDialog}
        title={`Edit ${plan.name} pricing`}
        description="Monthly PKR formula shown on the public pricing page. Feature modules are not changed here."
        submitLabel="Save pricing"
        formAction={formAction}
        busy={pending}
        dirty={dialog.dirty}
        onDirtyChange={dialog.setDirty}
        error={state.error}
        success={state.success}
      >
        <input type="hidden" name="plan_id" value={plan.id} />
        <DialogField
          id={`${plan.id}-base`}
          name="pricing_base_amount"
          label="Base amount (PKR / month)"
          type="number"
          required
          defaultValue={plan.pricingBaseAmount != null ? String(plan.pricingBaseAmount) : ""}
        />
        <DialogField
          id={`${plan.id}-per`}
          name="pricing_per_student_amount"
          label="Per active student (PKR / month)"
          type="number"
          required
          defaultValue={plan.pricingPerStudentAmount != null ? String(plan.pricingPerStudentAmount) : ""}
        />
        <DialogField
          id={`${plan.id}-max`}
          name="pricing_max_students"
          label="Maximum active students (pricing cap)"
          type="number"
          required
          defaultValue={plan.pricingMaxStudents != null ? String(plan.pricingMaxStudents) : ""}
        />
        {plan.id === "business" ? (
          <DialogField
            id={`${plan.id}-min`}
            name="pricing_min_students"
            label="Minimum active students (Business floor)"
            type="number"
            defaultValue={plan.pricingMinStudents != null ? String(plan.pricingMinStudents) : ""}
            placeholder="e.g. 1001"
          />
        ) : (
          <input type="hidden" name="pricing_min_students" value="" />
        )}
      </FormDialog>
    </>
  );
}
