"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

import { Spinner } from "@/components/ui/spinner";

export const submitButtonBaseClass =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60";

export const submitButtonPrimaryClass = `${submitButtonBaseClass} bg-teal font-medium text-white`;
export const submitButtonInkClass = `${submitButtonBaseClass} bg-ink font-semibold text-white`;
export const submitButtonDangerClass = `${submitButtonBaseClass} bg-red-700 text-white`;
export const submitButtonSecondaryClass = `${submitButtonBaseClass} border border-line bg-paper-elevated text-ink`;

type SubmitButtonProps = {
  children: ReactNode;
  pendingLabel?: string;
  className?: string;
  showSpinner?: boolean;
  formAction?: (payload: FormData) => void;
};

/** Use inside `<form>` with a Server Action or `formAction` — reads pending from `useFormStatus`. */
export function FormSubmitButton({
  children,
  pendingLabel = "Working…",
  className = submitButtonPrimaryClass,
  showSpinner = true,
  formAction,
}: SubmitButtonProps) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" formAction={formAction} disabled={pending} className={className} aria-busy={pending}>
      {pending ? (
        <>
          {showSpinner ? <Spinner size="sm" className="border-white/30 border-t-white" /> : null}
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/** Explicit pending flag (e.g. parent uses `useActionState`). */
export function LoadingSubmitButton({
  pending,
  children,
  pendingLabel = "Working…",
  className = submitButtonPrimaryClass,
  showSpinner = true,
  form,
}: SubmitButtonProps & { pending: boolean; form?: string }) {
  return (
    <button type="submit" form={form} disabled={pending} className={className} aria-busy={pending}>
      {pending ? (
        <>
          {showSpinner ? <Spinner size="sm" className="border-white/30 border-t-white" /> : null}
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}
