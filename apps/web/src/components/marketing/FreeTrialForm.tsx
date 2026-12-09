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
import { submitFreeTrialLeadFromForm } from "@/features/marketing-inbound/form-submitters";
import { initialSubmitMarketingLeadState } from "@/features/marketing-inbound/types";

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
] as const;
const TIMES = [
  "9:00–10:00",
  "10:00–11:00",
  "11:00–12:00",
  "14:00–15:00",
  "15:00–16:00",
  "16:00–17:00",
] as const;

export function FreeTrialForm() {
  const formId = useId();
  const [state, formAction, pending] = useActionState(
    submitFreeTrialLeadFromForm,
    initialSubmitMarketingLeadState,
  );
  const errors = state.fieldErrors ?? {};
  const successDialog = useMarketingSuccessDialog(state);

  return (
    <>
      <form noValidate action={formAction} className="space-y-5">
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

        <div className={marketingFormGridClass}>
          <Field
            formId={formId}
            id="name"
            name="name"
            label="Name"
            error={errors.name}
            disabled={pending}
          />
          <Field
            formId={formId}
            id="email"
            name="email"
            label="Email"
            type="email"
            error={errors.email}
            disabled={pending}
          />
          <Field
            formId={formId}
            id="schoolName"
            name="schoolName"
            label="School name"
            error={errors.schoolName}
            disabled={pending}
          />
          <Field
            formId={formId}
            id="schoolWebsite"
            name="schoolWebsite"
            label="School website"
            optional
            disabled={pending}
          />
          <Field
            formId={formId}
            id="city"
            name="city"
            label="City"
            error={errors.city}
            disabled={pending}
          />
          <Field
            formId={formId}
            id="phone"
            name="phone"
            label="Phone"
            type="tel"
            error={errors.phone}
            disabled={pending}
          />
          <Field
            formId={formId}
            id="studentCount"
            name="studentCount"
            label="Number of students"
            optional
            disabled={pending}
          />
          <Field
            formId={formId}
            id="branchCount"
            name="branchCount"
            label="Number of branches"
            optional
            disabled={pending}
          />
        </div>

        <div>
          <label className={fieldLabelClass} htmlFor={`${formId}-existing`}>
            Do you have an existing system?
          </label>
          <select
            id={`${formId}-existing`}
            name="existingSystem"
            className={fieldInputClass}
            disabled={pending}
          >
            <option value="">Select…</option>
            <option value="spreadsheets">Spreadsheets / paper</option>
            <option value="other">Another software</option>
            <option value="none">No system yet</option>
          </select>
        </div>

        <div>
          <label className={fieldLabelClass} htmlFor={`${formId}-notes`}>
            Anything we should know
          </label>
          <textarea
            id={`${formId}-notes`}
            name="notes"
            className={fieldTextareaClass}
            disabled={pending}
          />
        </div>

        <fieldset className="space-y-3">
          <legend className={fieldLabelClass}>Demo scheduling</legend>
          <label className="flex cursor-pointer gap-3 rounded-xl border border-line bg-field-fill p-4">
            <input
              type="radio"
              name="scheduleMode"
              value="schedule"
              defaultChecked
              disabled={pending}
            />
            <span className="text-sm text-ink">
              Yes — pick a weekday and time for the demo
            </span>
          </label>
          <label className="flex cursor-pointer gap-3 rounded-xl border border-line bg-field-fill p-4">
            <input
              type="radio"
              name="scheduleMode"
              value="message"
              disabled={pending}
            />
            <span className="text-sm text-ink">
              Not yet — send the trial request only
            </span>
          </label>
        </fieldset>

        <div className={marketingFormGridClass}>
          <div>
            <label className={fieldLabelClass} htmlFor={`${formId}-weekday`}>
              Preferred weekday
            </label>
            <select
              id={`${formId}-weekday`}
              name="preferredWeekday"
              className={fieldInputClass}
              disabled={pending}
            >
              <option value="">Select a weekday</option>
              {WEEKDAYS.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
            {errors.preferredWeekday ? (
              <p className={fieldErrorClass}>{errors.preferredWeekday}</p>
            ) : null}
          </div>
          <div>
            <label className={fieldLabelClass} htmlFor={`${formId}-time`}>
              Preferred time
            </label>
            <select
              id={`${formId}-time`}
              name="preferredTime"
              className={fieldInputClass}
              disabled={pending}
            >
              <option value="">Select a time</option>
              {TIMES.map((slot) => (
                <option key={slot} value={slot}>
                  {slot} PKT
                </option>
              ))}
            </select>
            <p className={fieldHintClass}>Weekdays, 9:00–17:00 PKT</p>
          </div>
        </div>

        <button
          type="submit"
          className={marketingFormSubmitClass}
          disabled={pending}
        >
          {pending ? "Submitting…" : "Book demo & start free trial"}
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

function Field({
  formId,
  id,
  name,
  label,
  type = "text",
  optional,
  error,
  disabled,
}: {
  formId: string;
  id: string;
  name: string;
  label: string;
  type?: string;
  optional?: boolean;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <label className={fieldLabelClass} htmlFor={`${formId}-${id}`}>
        {label}
        {optional ? (
          <span className="font-normal text-muted"> (optional)</span>
        ) : null}
      </label>
      <input
        id={`${formId}-${id}`}
        name={name}
        type={type}
        className={fieldInputClass}
        aria-invalid={Boolean(error)}
        disabled={disabled}
      />
      {error ? <p className={fieldErrorClass}>{error}</p> : null}
    </div>
  );
}
