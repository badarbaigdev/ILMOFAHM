"use client";

import { FormEvent, useId, useMemo, useState } from "react";

import {
  fieldErrorClass,
  fieldInputClass,
  fieldLabelClass,
  marketingFormGridClass,
} from "@/components/marketing/form-styles";
import {
  type DemoFormValues,
  type FieldErrors,
  validateDemoForm,
} from "@/features/marketing/validate";

const WEEKDAY_SLOTS = [
  "9:00",
  "10:00",
  "11:00",
  "12:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
] as const;

const empty: DemoFormValues = {
  name: "",
  email: "",
  schoolName: "",
  phone: "",
  preferredTime: "",
  notes: "",
};

export function DemoBookingPanel() {
  const formId = useId();
  const [values, setValues] = useState<DemoFormValues>(empty);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [selectedDay, setSelectedDay] = useState(8);
  const [selectedSlot, setSelectedSlot] = useState<string>("");
  const [status, setStatus] = useState<"idle" | "invalid" | "validated">(
    "idle",
  );

  const days = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const count = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: count }, (_, i) => i + 1);
  }, []);

  function update<K extends keyof DemoFormValues>(
    key: K,
    value: DemoFormValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = {
      ...values,
      preferredTime:
        selectedSlot && selectedDay
          ? `Day ${selectedDay} at ${selectedSlot} PKT`
          : values.preferredTime,
    };
    const nextErrors = validateDemoForm(payload);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setStatus("invalid");
      return;
    }
    setStatus("validated");
  }

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-5">
      {status === "validated" ? (
        <p
          className="rounded-xl border border-teal/40 bg-teal/10 px-4 py-3 text-sm text-white"
          role="status"
        >
          Booking details look valid. Scheduling is not live yet — we will connect
          calendar delivery later.
        </p>
      ) : null}
      {status === "invalid" ? (
        <p className="text-sm text-red-300" role="alert">
          Please correct the highlighted fields.
        </p>
      ) : null}

      <div
        className="rounded-2xl border border-white/10 bg-ink-soft/60 p-4"
        aria-label="Calendar preview"
      >
        <p className="text-center text-sm font-medium text-white/90">
          {new Date().toLocaleString("en-PK", {
            month: "long",
            year: "numeric",
          })}
        </p>
        <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs text-white/55">
          {["M", "T", "W", "T", "F", "S", "S"].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1">
          {days.map((day) => {
            const isWeekend = new Date(
              new Date().getFullYear(),
              new Date().getMonth(),
              day,
            ).getDay();
            const weekend = isWeekend === 0 || isWeekend === 6;
            const selected = day === selectedDay;
            return (
              <button
                key={day}
                type="button"
                disabled={weekend}
                onClick={() => setSelectedDay(day)}
                className={[
                  "rounded-lg py-2 text-sm",
                  weekend
                    ? "cursor-not-allowed text-white/25"
                    : "text-white/80 hover:bg-white/10",
                  selected ? "bg-white/20 font-semibold text-white" : "",
                ].join(" ")}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>

      <h3 className="text-sm font-semibold text-white/90">Open hours</h3>
      <div className="flex flex-wrap gap-2">
        {WEEKDAY_SLOTS.map((slot) => (
          <button
            key={slot}
            type="button"
            onClick={() => setSelectedSlot(slot)}
            className={[
              "rounded-full border px-3 py-1.5 text-xs font-medium",
              selectedSlot === slot
                ? "border-accent bg-accent text-white"
                : "border-white/25 text-white/80 hover:border-white/50",
            ].join(" ")}
          >
            {slot}
          </button>
        ))}
      </div>

      <div className={marketingFormGridClass}>
        <div>
          <label className={fieldLabelClass} htmlFor={`${formId}-name`}>
            Name
          </label>
          <input
            id={`${formId}-name`}
            className={fieldInputClass}
            value={values.name}
            onChange={(e) => update("name", e.target.value)}
            aria-invalid={Boolean(errors.name)}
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
            type="email"
            className={fieldInputClass}
            value={values.email}
            onChange={(e) => update("email", e.target.value)}
            aria-invalid={Boolean(errors.email)}
          />
          {errors.email ? (
            <p className={fieldErrorClass}>{errors.email}</p>
          ) : null}
        </div>
        <div>
          <label className={fieldLabelClass} htmlFor={`${formId}-phone`}>
            Phone
          </label>
          <input
            id={`${formId}-phone`}
            type="tel"
            className={fieldInputClass}
            value={values.phone}
            onChange={(e) => update("phone", e.target.value)}
          />
        </div>
        <div>
          <label className={fieldLabelClass} htmlFor={`${formId}-school`}>
            School name
          </label>
          <input
            id={`${formId}-school`}
            className={fieldInputClass}
            value={values.schoolName}
            onChange={(e) => update("schoolName", e.target.value)}
            aria-invalid={Boolean(errors.schoolName)}
          />
          {errors.schoolName ? (
            <p className={fieldErrorClass}>{errors.schoolName}</p>
          ) : null}
        </div>
      </div>

      <button
        type="submit"
        className="inline-flex w-full items-center justify-center rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
      >
        Book this hour
      </button>
    </form>
  );
}