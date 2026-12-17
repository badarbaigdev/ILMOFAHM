"use client";

import { useActionState, useEffect, useState } from "react";

import { AppDialog, DialogField, DialogTextarea } from "@/components/ui/dialog";
import { LoadingSubmitButton } from "@/components/ui/submit-button";
import { notifyTeachersAction } from "@/features/schools/dashboard/notify-teachers/actions";
import type { NotifyTeachersActionState } from "@/features/schools/dashboard/notify-teachers/types";

const initial: NotifyTeachersActionState = { error: null, success: null };

type NoticeKind = "meeting" | "attendance" | "general";

const KIND_OPTIONS: { id: NoticeKind; label: string; hint: string }[] = [
  { id: "meeting", label: "Meeting time", hint: "Date, time & place" },
  { id: "attendance", label: "Attendance", hint: "Classes not marked yet" },
  { id: "general", label: "General notice", hint: "Free-text message" },
];

export function NotifyTeachersDialog({ open, onClose, schoolId, today }: { open: boolean; onClose: () => void; schoolId: string; today: string }) {
  const [kind, setKind] = useState<NoticeKind>("attendance");
  const [formKey, setFormKey] = useState(0);
  const [phase, setPhase] = useState<"form" | "success">("form");
  const [successMessage, setSuccessMessage] = useState("");
  const [state, formAction, pending] = useActionState(notifyTeachersAction, initial);

  useEffect(() => {
    if (!open) {
      setPhase("form");
      setSuccessMessage("");
      setFormKey((k) => k + 1);
      setKind("attendance");
    }
  }, [open]);

  useEffect(() => {
    if (open && state.success) {
      setSuccessMessage(state.success);
      setPhase("success");
    }
  }, [state.success, open]);

  function handleDone() {
    setPhase("form");
    setFormKey((k) => k + 1);
    onClose();
  }

  if (phase === "success" && open) {
    return (
      <AppDialog open onClose={handleDone} title="Message sent" description="Your teaching staff will see this update when they sign in.">
        <div className="space-y-4 py-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal/10 text-teal" aria-hidden>
            <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none">
              <path d="M20 6 9 17l-5-5" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <p role="status" className="text-center text-base leading-relaxed text-ink">
            {successMessage}
          </p>
          <p className="text-center text-sm text-muted">A copy is kept under Activity in the menu.</p>
          <div className="flex justify-center pt-2">
            <button type="button" onClick={handleDone} className="rounded-lg bg-teal px-5 py-2.5 text-sm font-medium text-white">
              Done
            </button>
          </div>
        </div>
      </AppDialog>
    );
  }

  return (
    <AppDialog
      open={open && phase === "form"}
      onClose={onClose}
      title="Notify teachers"
      description="Pick what you want to send, add the details, then tap Send."
      busy={pending}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="rounded-md border border-line px-4 py-2 text-sm font-medium text-ink disabled:opacity-60"
          >
            Cancel
          </button>
          <LoadingSubmitButton
            form="notify-teachers-form"
            pending={pending}
            className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            pendingLabel="Sending…"
          >
            Send notification
          </LoadingSubmitButton>
        </div>
      }
    >
      <form key={formKey} id="notify-teachers-form" action={formAction} className="space-y-4">
        <input type="hidden" name="school_id" value={schoolId} />
        <input type="hidden" name="attendance_date" value={today} />
        <input type="hidden" name="notice_kind" value={kind} />

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-ink">What do you want to send?</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {KIND_OPTIONS.map((option) => {
              const selected = kind === option.id;
              return (
                <label
                  key={option.id}
                  className={
                    selected
                      ? "cursor-pointer rounded-xl border border-teal/40 bg-teal/5 px-3 py-3 text-sm no-underline"
                      : "cursor-pointer rounded-xl border border-line bg-paper px-3 py-3 text-sm hover:border-teal/30"
                  }
                >
                  <input
                    type="radio"
                    name="notice_kind_ui"
                    value={option.id}
                    checked={selected}
                    onChange={() => setKind(option.id)}
                    className="sr-only"
                  />
                  <span className="block font-semibold text-ink">{option.label}</span>
                  <span className="mt-0.5 block text-xs text-muted">{option.hint}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {kind === "meeting" ? (
          <>
            <DialogField id="meeting_at" name="meeting_at" label="Meeting at" type="datetime-local" required />
            <DialogField id="meeting_details" name="meeting_details" label="Details (optional)" placeholder="Staff room, agenda, etc." />
          </>
        ) : null}

        {kind === "attendance" ? (
          <p className="rounded-lg border border-line/80 bg-paper px-3 py-2.5 text-sm text-muted">
            Reminds teachers to mark attendance for each class that is still <span className="font-medium text-ink">open</span> for {today}.
          </p>
        ) : null}

        {kind === "general" ? (
          <DialogTextarea
            id="general_message"
            name="general_message"
            label="Message"
            required
            rows={4}
            placeholder="e.g. Parent meetings on Friday — please mark attendance on time."
          />
        ) : null}

        {state.error ? (
          <p role="alert" className="text-sm text-red-700">
            {state.error}
          </p>
        ) : null}
      </form>
    </AppDialog>
  );
}
