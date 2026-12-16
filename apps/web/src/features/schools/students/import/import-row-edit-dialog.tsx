"use client";

import { useActionState, useEffect } from "react";

import { DialogField } from "@/components/ui/dialog";
import { LoadingOverlay } from "@/components/ui/loading-overlay";
import {
  type SchoolStudentImportActionState,
  updateSchoolStudentImportRowAction,
} from "@/features/schools/students/import/actions";
import type { SchoolStudentImportRow } from "@/features/schools/students/import/queries";

const initial: SchoolStudentImportActionState = {
  error: null,
  success: null,
  batchId: null,
};

type Props = {
  schoolId: string;
  row: SchoolStudentImportRow;
  open: boolean;
  onClose: () => void;
};

export function ImportRowEditDialog({ schoolId, row, open, onClose }: Props) {
  const [state, formAction, pending] = useActionState(
    updateSchoolStudentImportRowAction,
    initial,
  );

  useEffect(() => {
    if (state.success) {
      onClose();
    }
  }, [state.success, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="presentation"
      onClick={onClose}
    >
      <form
        action={formAction}
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-line bg-paper-elevated p-4 shadow-lg"
        onClick={(event) => event.stopPropagation()}
      >
        <LoadingOverlay active={pending} scope="section" message="Saving…" />
        <input type="hidden" name="school_id" value={schoolId} />
        <input type="hidden" name="batch_id" value={row.batchId} />
        <input type="hidden" name="row_id" value={row.id} />

        <h3 className="text-sm font-medium text-ink">
          Edit row {row.rowNumber}
        </h3>
        <p className="mt-1 text-xs text-muted">
          Changes are checked again before you import.
        </p>

        <div className="mt-4 space-y-3">
          <DialogField
            id={`import-edit-${row.id}-student-number`}
            name="student_number"
            label="Student number"
            required
            defaultValue={row.studentNumber ?? ""}
          />
          <div className="grid grid-cols-2 gap-3">
            <DialogField
              id={`import-edit-${row.id}-first`}
              name="first_name"
              label="First name"
              required
              defaultValue={row.firstName ?? ""}
            />
            <DialogField
              id={`import-edit-${row.id}-last`}
              name="last_name"
              label="Last name"
              required
              defaultValue={row.lastName ?? ""}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <DialogField
              id={`import-edit-${row.id}-dob`}
              name="date_of_birth"
              label="Date of birth"
              type="date"
              defaultValue={row.dateOfBirth ?? ""}
            />
            <DialogField
              id={`import-edit-${row.id}-gender`}
              name="gender"
              label="Gender"
              defaultValue={row.gender ?? ""}
              placeholder="female / male"
            />
          </div>
          <DialogField
            id={`import-edit-${row.id}-year`}
            name="academic_year_name"
            label="Academic year"
            defaultValue={row.academicYearName ?? ""}
            placeholder="2026-27"
          />
          <div className="grid grid-cols-2 gap-3">
            <DialogField
              id={`import-edit-${row.id}-grade`}
              name="grade_name"
              label="Grade"
              defaultValue={row.gradeName ?? ""}
            />
            <DialogField
              id={`import-edit-${row.id}-section`}
              name="section_name"
              label="Section"
              defaultValue={row.sectionName ?? ""}
            />
          </div>
          <div className="border-t border-line pt-3">
            <p className="text-xs font-medium text-muted">
              Guardian (optional)
            </p>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <DialogField
                id={`import-edit-${row.id}-g-first`}
                name="guardian_first_name"
                label="First name"
                defaultValue={row.guardianFirstName ?? ""}
              />
              <DialogField
                id={`import-edit-${row.id}-g-last`}
                name="guardian_last_name"
                label="Last name"
                defaultValue={row.guardianLastName ?? ""}
              />
            </div>
            <div className="mt-3 space-y-3">
              <DialogField
                id={`import-edit-${row.id}-g-phone`}
                name="guardian_phone"
                label="Phone"
                defaultValue={row.guardianPhone ?? ""}
              />
              <DialogField
                id={`import-edit-${row.id}-g-email`}
                name="guardian_email"
                label="Email"
                type="email"
                defaultValue={row.guardianEmail ?? ""}
              />
            </div>
          </div>
        </div>

        {state.error ? (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {state.error}
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            {pending ? "Saving…" : "Save row"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-line px-4 py-2 text-sm text-ink"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
