"use client";

import { useActionState, useEffect, useState } from "react";

import { AppDialog, DialogField, DialogTextarea } from "@/components/ui/dialog";
import { type NotifyTeachersActionState, notifyTeachersAction } from "@/features/schools/dashboard/notify-teachers-actions";

const initial: NotifyTeachersActionState = { error: null, success: null };

type NoticeKind = "meeting" | "attendance" | "general";

const KIND_OPTIONS: { id: NoticeKind; label: string }[] = [
  { id: "meeting", label: "Meeting time" },
  { id: "attendance", label: "Attendance reminder" },
  { id: "general", label: "General notice" },
];

export function NotifyTeachersDialog({ open, onClose, schoolId, today }: { open: boolean; onClose: () => void; schoolId: string; today: string }) {
  const [kind, setKind] = useState<NoticeKind>("attendance");
  const [state, formAction, pending] = useActionState(notifyTeachersAction, initial);

  useEffect(() => {
    if (!open) return undefined;
    if (state.success) {
      const timer = window.setTimeout(() => onClose(), 1400);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [state.success, onClose, open]);

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      title="Notify teachers"
      description="Teachers see these in the school activity feed."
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
          <button
            type="submit"
            form="notify-teachers-form"
            disabled={pending}
            className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            {pending ? "Sending…" : "Send"}
          </button>
        </div>
      }
    >
      <form id="notify-teachers-form" action={formAction} className="space-y-4">
        <input type="hidden" name="school_id" value={schoolId} />
        <input type="hidden" name="attendance_date" value={today} />
        <input type="hidden" name="notice_kind" value={kind} />

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-ink">Message type</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {KIND_OPTIONS.map((option) => {
              const selected = kind === option.id;
              return (
                <label
                  key={option.id}
                  className={
                    selected
                      ? "cursor-pointer rounded-xl border border-teal/40 bg-teal/5 px-3 py-2.5 text-sm font-medium text-ink"
                      : "cursor-pointer rounded-xl border border-line bg-paper px-3 py-2.5 text-sm text-muted hover:border-line hover:text-ink"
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
                  {option.label}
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
            Sends a reminder for each class register that is still <span className="font-medium text-ink">draft</span> or{" "}
            <span className="font-medium text-ink">not started</span> for {today}.
          </p>
        ) : null}

        {kind === "general" ? (
          <DialogTextarea
            id="general_message"
            name="general_message"
            label="Message"
            required
            rows={4}
            placeholder="e.g. Parent meetings on Friday — please keep registers up to date."
          />
        ) : null}

        {state.error ? (
          <p role="alert" className="text-sm text-red-700">
            {state.error}
          </p>
        ) : null}
        {state.success ? (
          <p role="status" className="text-sm text-teal">
            {state.success}
          </p>
        ) : null}
      </form>
    </AppDialog>
  );
}
