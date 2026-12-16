"use client";

import { useActionState } from "react";

import { LoadingOverlay } from "@/components/ui/loading-overlay";
import { useNavigationLoading } from "@/components/ui/navigation-loading";

import { BulkImportFormatGuide } from "@/features/schools/bulk-import/format-guide";
import type { BulkImportTemplateId } from "@/features/schools/bulk-import/templates";

export type SimpleCsvImportActionState = {
  error: string | null;
  success: string | null;
  importedCount: number;
  failedRows: Array<{ rowNumber: number; message: string }>;
};

type Props = {
  schoolId: string;
  canManage: boolean;
  templateId: BulkImportTemplateId;
  heading: string;
  description: string;
  showPhotoNote?: boolean;
  action: (
    prev: SimpleCsvImportActionState,
    formData: FormData,
  ) => Promise<SimpleCsvImportActionState>;
};

const initial: SimpleCsvImportActionState = {
  error: null,
  success: null,
  importedCount: 0,
  failedRows: [],
};

export function SimpleCsvImportPanel({
  schoolId,
  canManage,
  templateId,
  heading,
  description,
  showPhotoNote = false,
  action,
}: Props) {
  const [state, formAction, pending] = useActionState(action, initial);
  const { startNavigation } = useNavigationLoading();

  return (
    <section
      aria-labelledby={`bulk-import-${templateId}-heading`}
      className="mt-12"
    >
      <h2
        id={`bulk-import-${templateId}-heading`}
        className="text-sm font-semibold tracking-wide text-ink uppercase"
      >
        {heading}
      </h2>
      <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>

      <BulkImportFormatGuide
        templateId={templateId}
        showPhotoNote={showPhotoNote}
      />

      {canManage ? (
        <form
          action={formAction}
          className="mt-6 grid gap-4 sm:grid-cols-2"
          onSubmit={() => startNavigation("Importing…")}
        >
          <input type="hidden" name="school_id" value={schoolId} />
          <label className="block text-sm sm:col-span-2">
            <span className="text-muted">CSV file</span>
            <input
              type="file"
              name="file"
              accept=".csv,text/csv"
              required
              className="mt-1 block w-full max-w-md text-sm"
            />
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={pending}
              className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {pending ? "Importing…" : "Upload and import"}
            </button>
          </div>
        </form>
      ) : (
        <p className="mt-4 text-sm text-muted">
          You can view the format; importing requires manage access.
        </p>
      )}

      {state.error ? (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p role="status" className="mt-4 text-sm text-teal">
          {state.success}
        </p>
      ) : null}

      {state.failedRows.length > 0 ? (
        <div className="mt-4 overflow-x-auto rounded-md border border-line">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[#eef5f3] text-xs font-semibold text-ink">
              <tr>
                <th className="px-3 py-2">Row</th>
                <th className="px-3 py-2">Issue</th>
              </tr>
            </thead>
            <tbody>
              {state.failedRows.map((row) => (
                <tr key={row.rowNumber} className="border-t border-line">
                  <td className="px-3 py-2 text-muted">{row.rowNumber}</td>
                  <td className="px-3 py-2 text-red-800">{row.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <LoadingOverlay active={pending} message="Importing…" />
    </section>
  );
}
