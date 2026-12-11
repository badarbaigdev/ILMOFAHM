"use client";

import { useActionState, useId, useMemo, useState } from "react";

import { MarketingSuccessDialog } from "@/components/marketing/MarketingSuccessDialog";
import { useMarketingFormSurface } from "@/components/marketing/marketing-form-surface";
import {
  fieldInputClass,
  marketingFieldClasses,
  marketingFormGridClass,
} from "@/components/marketing/form-styles";
import { useMarketingSuccessDialog } from "@/components/marketing/use-marketing-success-dialog";
import { FormSubmitErrorAlert } from "@/components/marketing/FormSubmitErrorAlert";
import { submitDemoBookingFromForm } from "@/features/marketing-inbound/form-submitters";
import { initialSubmitMarketingLeadState } from "@/features/marketing-inbound/types";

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

export function DemoBookingPanel() {
  const formId = useId();
  const [selectedDay, setSelectedDay] = useState(8);
  const [selectedSlot, setSelectedSlot] = useState<string>("");
  const [state, formAction, pending] = useActionState(
    submitDemoBookingFromForm,
    initialSubmitMarketingLeadState,
  );
  const errors = state.fieldErrors ?? {};
  const surface = useMarketingFormSurface();
  const fields = marketingFieldClasses(surface);
  const successDialog = useMarketingSuccessDialog(state);

  const days = useMemo(() => {
    const now = new Date();
    const count = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return Array.from({ length: count }, (_, i) => i + 1);
  }, []);

  const preferredTime =
    selectedSlot && selectedDay
      ? `${selectedDay} ${new Date().toLocaleString("en-PK", { month: "long" })} at ${selectedSlot} PKT`
      : "";

  return (
    <>
      <form noValidate action={formAction} className="space-y-5">
        <input
          type="hidden"
          name="website"
          value=""
          tabIndex={-1}
          aria-hidden
        />
        <input type="hidden" name="calendarDay" value={String(selectedDay)} />
        <input type="hidden" name="calendarSlot" value={selectedSlot} />
        <input type="hidden" name="preferredTime" value={preferredTime} />
        <input type="hidden" name="notes" value="" />

        {state.error ? (
          <FormSubmitErrorAlert
            error={state.error}
            errorCode={state.errorCode}
            errorHint={state.errorHint}
          />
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
          <div className="mt-2 grid grid-cols-7 gap-1">
            {days.map((day) => {
              const weekend = new Date(
                new Date().getFullYear(),
                new Date().getMonth(),
                day,
              ).getDay();
              const isWeekend = weekend === 0 || weekend === 6;
              const selected = day === selectedDay;
              return (
                <button
                  key={day}
                  type="button"
                  disabled={isWeekend || pending}
                  onClick={() => setSelectedDay(day)}
                  className={[
                    "rounded-lg py-2 text-sm",
                    isWeekend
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
              disabled={pending}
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
            <label className={fields.label} htmlFor={`${formId}-name`}>
              Name
            </label>
            <input
              id={`${formId}-name`}
              name="name"
              className={fieldInputClass}
              disabled={pending}
              aria-invalid={Boolean(errors.name)}
            />
            {errors.name ? <p className={fields.error}>{errors.name}</p> : null}
          </div>
          <div>
            <label className={fields.label} htmlFor={`${formId}-email`}>
              Email
            </label>
            <input
              id={`${formId}-email`}
              name="email"
              type="email"
              className={fieldInputClass}
              disabled={pending}
              aria-invalid={Boolean(errors.email)}
            />
            {errors.email ? (
              <p className={fields.error}>{errors.email}</p>
            ) : null}
          </div>
          <div>
            <label className={fields.label} htmlFor={`${formId}-phone`}>
              Phone
            </label>
            <input
              id={`${formId}-phone`}
              name="phone"
              type="tel"
              className={fieldInputClass}
              disabled={pending}
            />
          </div>
          <div>
            <label className={fields.label} htmlFor={`${formId}-school`}>
              School name
            </label>
            <input
              id={`${formId}-school`}
              name="schoolName"
              className={fieldInputClass}
              disabled={pending}
              aria-invalid={Boolean(errors.schoolName)}
            />
            {errors.schoolName ? (
              <p className={fields.error}>{errors.schoolName}</p>
            ) : null}
          </div>
        </div>

        <button
          type="submit"
          disabled={pending}
          className="inline-flex w-full items-center justify-center rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {pending ? "Booking…" : "Book this hour"}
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
