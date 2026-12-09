"use client";

import { useActionState, useId } from "react";

import { MarketingSuccessDialog } from "@/components/marketing/MarketingSuccessDialog";
import {
  fieldErrorClass,
  fieldHintClass,
  fieldInputClass,
  fieldLabelClass,
  fieldTextareaClass,
  marketingFormSubmitClass,
} from "@/components/marketing/form-styles";
import { useMarketingSuccessDialog } from "@/components/marketing/use-marketing-success-dialog";
import { FormSubmitErrorAlert } from "@/components/marketing/FormSubmitErrorAlert";
import { submitDemoBookingFromForm } from "@/features/marketing-inbound/form-submitters";
import { initialSubmitMarketingLeadState } from "@/features/marketing-inbound/types";

/**
 * Simple demo request form (used where calendar UI is not shown).
 */
export function DemoForm() {
  const formId = useId();
  const [state, formAction, pending] = useActionState(
    submitDemoBookingFromForm,
    initialSubmitMarketingLeadState,
  );
  const errors = state.fieldErrors ?? {};
  const successDialog = useMarketingSuccessDialog(state);

  return (
    <>
      <form
        noValidate
        action={formAction}
        className="mx-auto w-full max-w-xl space-y-5"
      >
        <input type="hidden" name="website" value="" aria-hidden />
        <input type="hidden" name="calendarDay" value="" />
        <input type="hidden" name="calendarSlot" value="" />

        {state.error ? (
          <FormSubmitErrorAlert
            error={state.error}
            errorCode={state.errorCode}
            errorHint={state.errorHint}
          />
        ) : null}

        <div>
          <label className={fieldLabelClass} htmlFor={`${formId}-name`}>
            Name
          </label>
          <input
            id={`${formId}-name`}
            name="name"
            autoComplete="name"
            className={fieldInputClass}
            disabled={pending}
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name ? (
            <p className={fieldErrorClass}>{errors.name}</p>
          ) : null}
        </div>

        <div>
          <label className={fieldLabelClass} htmlFor={`${formId}-email`}>
            Work email
          </label>
          <input
            id={`${formId}-email`}
            name="email"
            type="email"
            autoComplete="email"
            className={fieldInputClass}
            disabled={pending}
            aria-invalid={Boolean(errors.email)}
          />
          {errors.email ? (
            <p className={fieldErrorClass}>{errors.email}</p>
          ) : null}
        </div>

        <div>
          <label className={fieldLabelClass} htmlFor={`${formId}-school`}>
            School or academy name
          </label>
          <input
            id={`${formId}-school`}
            name="schoolName"
            className={fieldInputClass}
            disabled={pending}
            aria-invalid={Boolean(errors.schoolName)}
          />
          {errors.schoolName ? (
            <p className={fieldErrorClass}>{errors.schoolName}</p>
          ) : null}
        </div>

        <div>
          <label className={fieldLabelClass} htmlFor={`${formId}-phone`}>
            Phone <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id={`${formId}-phone`}
            name="phone"
            type="tel"
            autoComplete="tel"
            className={fieldInputClass}
            disabled={pending}
          />
        </div>

        <div>
          <label className={fieldLabelClass} htmlFor={`${formId}-time`}>
            Preferred time{" "}
            <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id={`${formId}-time`}
            name="preferredTime"
            className={fieldInputClass}
            placeholder="e.g. Weekday mornings"
            disabled={pending}
          />
          <p className={fieldHintClass}>We will confirm by email.</p>
        </div>

        <div>
          <label className={fieldLabelClass} htmlFor={`${formId}-notes`}>
            Notes <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            id={`${formId}-notes`}
            name="notes"
            className={fieldTextareaClass}
            disabled={pending}
          />
        </div>

        <button
          type="submit"
          className={marketingFormSubmitClass}
          disabled={pending}
        >
          {pending ? "Sending…" : "Request a demo"}
        </button>
      </form>
      <MarketingSuccessDialog
        open={successDialog.open}
        onClose={successDialog.close}
        details={successDialog.details}
      />
    </>
  );
}
