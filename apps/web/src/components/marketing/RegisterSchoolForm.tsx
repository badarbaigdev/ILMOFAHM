"use client";

import { useActionState, useId } from "react";

import {
  fieldErrorClass,
  fieldHintClass,
  fieldInputClass,
  fieldLabelClass,
  fieldTextareaClass,
  marketingFormGridClass,
  marketingFormSubmitClass,
} from "@/components/marketing/form-styles";
import { MarketingSuccessDialog } from "@/components/marketing/MarketingSuccessDialog";
import { useMarketingSuccessDialog } from "@/components/marketing/use-marketing-success-dialog";
import { FormSubmitErrorAlert } from "@/components/marketing/FormSubmitErrorAlert";
import { formHelpers } from "@/features/marketing/content";
import { submitSchoolApplicationAction } from "@/features/school-applications/actions";
import { initialSubmitSchoolApplicationState } from "@/features/school-applications/types";

export function RegisterSchoolForm({
  panel = false,
  lockedApplicantEmail,
  defaultApplicantName,
}: {
  panel?: boolean;
  /** Lock work email (signed-in school prospect). */
  lockedApplicantEmail?: string;
  defaultApplicantName?: string;
}) {
  const lockedEmail = lockedApplicantEmail?.trim().toLowerCase() || null;
  const formId = useId();
  const [state, formAction, pending] = useActionState(
    submitSchoolApplicationAction,
    initialSubmitSchoolApplicationState,
  );

  const errors = state.fieldErrors ?? {};
  const successDialog = useMarketingSuccessDialog(state);

  return (
    <>
      <form
        noValidate
        action={formAction}
        className={[
          "relative w-full space-y-5",
          panel ? "" : "mx-auto max-w-xl",
        ].join(" ")}
      >
        {/* Honeypot — visually and accessibly hidden; bots that fill it are rejected. */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor={`${formId}-website`}>Company website</label>
          <input
            id={`${formId}-website`}
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            defaultValue=""
          />
        </div>

        {state.error ? (
          <FormSubmitErrorAlert
            error={state.error}
            errorCode={state.errorCode}
            errorHint={state.errorHint}
          />
        ) : null}

        <div className={panel ? marketingFormGridClass : "contents"}>
          <div>
            <label className={fieldLabelClass} htmlFor={`${formId}-school`}>
              School name
            </label>
            <input
              id={`${formId}-school`}
              name="schoolName"
              className={fieldInputClass}
              required
              disabled={pending}
              aria-invalid={Boolean(errors.schoolName)}
              aria-describedby={
                errors.schoolName ? `${formId}-school-error` : undefined
              }
            />
            {errors.schoolName ? (
              <p id={`${formId}-school-error`} className={fieldErrorClass}>
                {errors.schoolName}
              </p>
            ) : null}
          </div>

          <div>
            <label className={fieldLabelClass} htmlFor={`${formId}-applicant`}>
              Your name
            </label>
            <input
              id={`${formId}-applicant`}
              name="applicantName"
              autoComplete="name"
              className={fieldInputClass}
              required
              disabled={pending}
              defaultValue={defaultApplicantName}
              aria-invalid={Boolean(errors.applicantName)}
              aria-describedby={
                errors.applicantName ? `${formId}-applicant-error` : undefined
              }
            />
            {errors.applicantName ? (
              <p id={`${formId}-applicant-error`} className={fieldErrorClass}>
                {errors.applicantName}
              </p>
            ) : null}
          </div>

          <div>
            <label className={fieldLabelClass} htmlFor={`${formId}-email`}>
              Work email
            </label>
            <input
              id={`${formId}-email`}
              name="applicantEmail"
              type="email"
              autoComplete="email"
              className={fieldInputClass}
              required
              disabled={pending || Boolean(lockedEmail)}
              readOnly={Boolean(lockedEmail)}
              defaultValue={lockedEmail ?? undefined}
              aria-invalid={Boolean(errors.applicantEmail)}
              aria-describedby={
                errors.applicantEmail ? `${formId}-email-error` : undefined
              }
            />
            {errors.applicantEmail ? (
              <p id={`${formId}-email-error`} className={fieldErrorClass}>
                {errors.applicantEmail}
              </p>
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
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={
                errors.phone ? `${formId}-phone-error` : undefined
              }
            />
            {errors.phone ? (
              <p id={`${formId}-phone-error`} className={fieldErrorClass}>
                {errors.phone}
              </p>
            ) : null}
          </div>

          <div>
            <label className={fieldLabelClass} htmlFor={`${formId}-city`}>
              City
            </label>
            <input
              id={`${formId}-city`}
              name="city"
              autoComplete="address-level2"
              className={fieldInputClass}
              required
              disabled={pending}
              aria-invalid={Boolean(errors.city)}
              aria-describedby={
                errors.city ? `${formId}-city-error` : undefined
              }
            />
            {errors.city ? (
              <p id={`${formId}-city-error`} className={fieldErrorClass}>
                {errors.city}
              </p>
            ) : null}
          </div>

          <div>
            <label className={fieldLabelClass} htmlFor={`${formId}-type`}>
              Institution type
            </label>
            <select
              id={`${formId}-type`}
              name="institutionType"
              className={fieldInputClass}
              required
              defaultValue=""
              disabled={pending}
              aria-invalid={Boolean(errors.institutionType)}
              aria-describedby={
                errors.institutionType ? `${formId}-type-error` : undefined
              }
            >
              <option value="">Select type</option>
              <option value="school">School</option>
              <option value="academy">Academy</option>
              <option value="both">School and academy</option>
            </select>
            {errors.institutionType ? (
              <p id={`${formId}-type-error`} className={fieldErrorClass}>
                {errors.institutionType}
              </p>
            ) : (
              <p className={fieldHintClass}>
                Helps platform operators tailor onboarding after approval.
              </p>
            )}
          </div>
        </div>

        <div>
          <label className={fieldLabelClass} htmlFor={`${formId}-message`}>
            Additional details{" "}
            <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            id={`${formId}-message`}
            name="message"
            className={fieldTextareaClass}
            disabled={pending}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={
              errors.message ? `${formId}-message-error` : undefined
            }
          />
          {errors.message ? (
            <p id={`${formId}-message-error`} className={fieldErrorClass}>
              {errors.message}
            </p>
          ) : null}
        </div>

        <p className="text-xs leading-relaxed text-muted">
          {formHelpers.register}
        </p>

        <button
          type="submit"
          className={marketingFormSubmitClass}
          disabled={pending}
        >
          {pending ? "Submitting…" : "Submit application"}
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
