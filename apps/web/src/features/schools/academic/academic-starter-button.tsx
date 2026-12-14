"use client";

import { useActionState } from "react";

import {
  type SchoolAcademicActionState,
  seedSchoolAcademicStarterAction,
} from "@/features/schools/academic/actions";

const initial: SchoolAcademicActionState = { error: null, success: null };

export function SchoolAcademicStarterButton({
  schoolId,
  compact = false,
}: {
  schoolId: string;
  compact?: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    seedSchoolAcademicStarterAction,
    initial,
  );

  return (
    <div className={compact ? "" : "mt-3"}>
      <form action={formAction}>
        <input type="hidden" name="school_id" value={schoolId} />
        <button
          type="submit"
          disabled={pending}
          className={
            compact
              ? "rounded-md bg-teal px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
              : "rounded-md bg-teal px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
          }
        >
          {pending
            ? "Creating…"
            : "Add Lahore standard classes (PG–Class 10, Section A)"}
        </button>
      </form>
      {state.error ? (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p role="status" className="mt-2 text-sm text-teal">
          {state.success}
        </p>
      ) : null}
    </div>
  );
}
