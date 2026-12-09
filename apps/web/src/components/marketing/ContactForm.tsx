"use client";

import { useActionState, useId } from "react";

import { MarketingSuccessDialog } from "@/components/marketing/MarketingSuccessDialog";
import {
  fieldErrorClass,
  fieldHintClass,
  fieldInputClass,
  fieldLabelClass,
  fieldTextareaClass,
  marketingFormGridClass,
  marketingFormSubmitClass,
} from "@/components/marketing/form-styles";
import { useMarketingSuccessDialog } from "@/components/marketing/use-marketing-success-dialog";
import { FormSubmitErrorAlert } from "@/components/marketing/FormSubmitErrorAlert";
import { submitContactLeadFromForm } from "@/features/marketing-inbound/form-submitters";
import { initialSubmitMarketingLeadState } from "@/features/marketing-inbound/types";

export function ContactForm({ panel = false }: { panel?: boolean }) {
  const formId = useId();
  const [state, formAction, pending] = useActionState(
    submitContactLeadFromForm,
    initialSubmitMarketingLeadState,
  );
  const errors = state.fieldErrors ?? {};
  const successDialog = useMarketingSuccessDialog(state);

  return (
    <>
      <form
        noValidate
        action={formAction}
        className={["w-full space-y-5", panel ? "" : "mx-auto max-w-xl"].join(
          " ",
        )}
      >
        <div className="hidden" aria-hidden>
          <input name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        {state.error ? (
          <FormSubmitErrorAlert
            error={state.error}
            errorCode={state.errorCode}
            errorHint={state.errorHint}
          />
        ) : null}

        <div
          className={
            panel
              ? marketingFormGridClass
              : "flex flex-col gap-5 [&>div]:w-full"
          }
        >
          <div>
            <label className={fieldLabelClass} htmlFor={`${formId}-name`}>
              Name
            </label>
            <input
              id={`${formId}-name`}
              name="name"
              autoComplete="name"
              className={fieldInputClass}
              aria-invalid={Boolean(errors.name)}
              disabled={pending}
            />
            {errors.name ? (
              <p className={fieldErrorClass}>{errors.name}</p>
            ) : null}
          </div>
          <div>
            <label className={fieldLabelClass} htmlFor={`${formId}-email`}>
              Email
            </label>
            <input
              id={`${formId}-email`}
              name="email"
              type="email"
              autoComplete="email"
              className={fieldInputClass}
              aria-invalid={Boolean(errors.email)}
              disabled={pending}
            />
            {errors.email ? (
              <p className={fieldErrorClass}>{errors.email}</p>
            ) : null}
          </div>
          <div>
            <label className={fieldLabelClass} htmlFor={`${formId}-subject`}>
              Subject
            </label>
            <input
              id={`${formId}-subject`}
              name="subject"
              className={fieldInputClass}
              aria-invalid={Boolean(errors.subject)}
              disabled={pending}
            />
            {errors.subject ? (
              <p className={fieldErrorClass}>{errors.subject}</p>
            ) : null}
          </div>
          <div className={panel ? "sm:col-span-2" : ""}>
            <label className={fieldLabelClass} htmlFor={`${formId}-message`}>
              Message
            </label>
            <textarea
              id={`${formId}-message`}
              name="message"
              className={fieldTextareaClass}
              aria-invalid={Boolean(errors.message)}
              disabled={pending}
            />
            {errors.message ? (
              <p className={fieldErrorClass}>{errors.message}</p>
            ) : (
              <p className={fieldHintClass}>At least 10 characters.</p>
            )}
          </div>
        </div>

        <button
          type="submit"
          className={marketingFormSubmitClass}
          disabled={pending}
        >
          {pending ? "Sending…" : "Send message"}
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
