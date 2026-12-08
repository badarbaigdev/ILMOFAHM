"use client";

import { FormEvent, useId, useState } from "react";

import {
  fieldErrorClass,
  fieldHintClass,
  fieldInputClass,
  fieldLabelClass,
  fieldTextareaClass,
  marketingFormGridClass,
  marketingFormSubmitClass,
} from "@/components/marketing/form-styles";
import { formNotices } from "@/features/marketing/content";
import {
  type FieldErrors,
  type TrialFormValues,
  validateTrialForm,
} from "@/features/marketing/validate";

const empty: TrialFormValues = {
  name: "",
  email: "",
  schoolName: "",
  schoolWebsite: "",
  city: "",
  phone: "",
  studentCount: "",
  branchCount: "",
  existingSystem: "",
  notes: "",
  scheduleMode: "schedule",
  preferredWeekday: "",
  preferredTime: "",
};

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
  const [values, setValues] = useState<TrialFormValues>(empty);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<"idle" | "invalid" | "validated">(
    "idle",
  );

  function update<K extends keyof TrialFormValues>(
    key: K,
    value: TrialFormValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateTrialForm(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setStatus("invalid");
      return;
    }
    setStatus("validated");
  }

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-5">
      <p
        className="rounded-xl border border-line/80 bg-field-fill px-4 py-3 text-sm text-muted"
        role="note"
      >
        {formNotices.demoStage}
      </p>

      {status === "validated" ? (
        <p
          className="rounded-xl border border-teal/30 bg-teal/10 px-4 py-3 text-sm text-ink"
          role="status"
        >
          Your trial request looks valid. Delivery is not connected yet — we will
          store requests in a later milestone.
        </p>
      ) : null}

      {status === "invalid" ? (
        <p className="text-sm text-red-800" role="alert">
          Please correct the highlighted fields.
        </p>
      ) : null}

      <div className={marketingFormGridClass}>
        <Field
          formId={formId}
          id="name"
          label="Name"
          value={values.name}
          error={errors.name}
          onChange={(v) => update("name", v)}
          autoComplete="name"
        />
        <Field
          formId={formId}
          id="email"
          label="Email"
          type="email"
          value={values.email}
          error={errors.email}
          onChange={(v) => update("email", v)}
          autoComplete="email"
        />
        <Field
          formId={formId}
          id="school"
          label="School name"
          value={values.schoolName}
          error={errors.schoolName}
          onChange={(v) => update("schoolName", v)}
        />
        <Field
          formId={formId}
          id="website"
          label="School website"
          optional
          value={values.schoolWebsite}
          onChange={(v) => update("schoolWebsite", v)}
        />
        <Field
          formId={formId}
          id="city"
          label="City"
          value={values.city}
          error={errors.city}
          onChange={(v) => update("city", v)}
        />
        <Field
          formId={formId}
          id="phone"
          label="Phone"
          type="tel"
          value={values.phone}
          error={errors.phone}
          onChange={(v) => update("phone", v)}
          autoComplete="tel"
        />
        <Field
          formId={formId}
          id="students"
          label="Number of students"
          optional
          value={values.studentCount}
          onChange={(v) => update("studentCount", v)}
        />
        <Field
          formId={formId}
          id="branches"
          label="Number of branches"
          optional
          value={values.branchCount}
          onChange={(v) => update("branchCount", v)}
        />
      </div>

      <div>
        <label className={fieldLabelClass} htmlFor={`${formId}-existing`}>
          Do you have an existing system?
        </label>
        <select
          id={`${formId}-existing`}
          className={fieldInputClass}
          value={values.existingSystem}
          onChange={(e) => update("existingSystem", e.target.value)}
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
          className={fieldTextareaClass}
          value={values.notes}
          onChange={(e) => update("notes", e.target.value)}
        />
      </div>

      <fieldset className="space-y-3">
        <legend className={fieldLabelClass}>Demo scheduling</legend>
        <label className="flex cursor-pointer gap-3 rounded-xl border border-line bg-field-fill p-4">
          <input
            type="radio"
            name="scheduleMode"
            checked={values.scheduleMode === "schedule"}
            onChange={() => update("scheduleMode", "schedule")}
          />
          <span className="text-sm text-ink">
            Yes — pick a weekday and time for the demo
          </span>
        </label>
        <label className="flex cursor-pointer gap-3 rounded-xl border border-line bg-field-fill p-4">
          <input
            type="radio"
            name="scheduleMode"
            checked={values.scheduleMode === "message"}
            onChange={() => update("scheduleMode", "message")}
          />
          <span className="text-sm text-ink">
            Not yet — send the trial request only
          </span>
        </label>
      </fieldset>

      {values.scheduleMode === "schedule" ? (
        <div className={marketingFormGridClass}>
          <div>
            <label className={fieldLabelClass} htmlFor={`${formId}-weekday`}>
              Preferred weekday
            </label>
            <select
              id={`${formId}-weekday`}
              className={fieldInputClass}
              value={values.preferredWeekday}
              onChange={(e) => update("preferredWeekday", e.target.value)}
              aria-invalid={Boolean(errors.preferredWeekday)}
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
              className={fieldInputClass}
              value={values.preferredTime}
              onChange={(e) => update("preferredTime", e.target.value)}
            >
              <option value="">Select a time</option>
              {TIMES.map((slot) => (
                <option key={slot} value={slot}>
                  {slot} PKT
                </option>
              ))}
            </select>
            <p className={fieldHintClass}>Weekdays 9:00–17:00 — illustrative.</p>
          </div>
        </div>
      ) : null}

      <button type="submit" className={marketingFormSubmitClass}>
        Book demo &amp; start free trial
      </button>
    </form>
  );
}

function Field({
  formId,
  id,
  label,
  value,
  error,
  onChange,
  type = "text",
  optional,
  autoComplete,
}: {
  formId: string;
  id: string;
  label: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  type?: string;
  optional?: boolean;
  autoComplete?: string;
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
        type={type}
        autoComplete={autoComplete}
        className={fieldInputClass}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
      />
      {error ? <p className={fieldErrorClass}>{error}</p> : null}
    </div>
  );
}