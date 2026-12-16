"use client";

import { useActionState, useMemo, useState } from "react";

import { LoadingOverlay } from "@/components/ui/loading-overlay";
import { useNavigationLoading } from "@/components/ui/navigation-loading";
import { BulkImportFormatGuide } from "@/features/schools/bulk-import/format-guide";
import {
  type SchoolStudentImportActionState,
  commitSchoolStudentImportAction,
  deleteSchoolStudentImportBatchAction,
  deleteSchoolStudentImportRowAction,
  dryRunSchoolStudentImportAction,
} from "@/features/schools/students/import/actions";
import { ImportRowEditDialog } from "@/features/schools/students/import/import-row-edit-dialog";
import type {
  SchoolStudentImportBatchRow,
  SchoolStudentImportRow,
} from "@/features/schools/students/import/queries";

const initial: SchoolStudentImportActionState = {
  error: null,
  success: null,
  batchId: null,
};

type Props = {
  schoolId: string;
  batches: SchoolStudentImportBatchRow[];
  activeBatch: SchoolStudentImportBatchRow | null;
  activeRows: SchoolStudentImportRow[];
  canManage: boolean;
};

export function SchoolStudentImportPanel({
  schoolId,
  batches,
  activeBatch,
  activeRows,
  canManage,
}: Props) {
  const [dryRunState, dryRunAction, dryRunPending] = useActionState(
    dryRunSchoolStudentImportAction,
    initial,
  );
  const [commitState, commitAction, commitPending] = useActionState(
    commitSchoolStudentImportAction,
    initial,
  );
  const [, deleteRowAction, deleteRowPending] = useActionState(
    deleteSchoolStudentImportRowAction,
    initial,
  );
  const [, deleteBatchAction, deleteBatchPending] = useActionState(
    deleteSchoolStudentImportBatchAction,
    initial,
  );

  const { startNavigation } = useNavigationLoading();
  const [editRow, setEditRow] = useState<SchoolStudentImportRow | null>(null);
  const [issuesOnly, setIssuesOnly] = useState(true);

  const pageBusy = dryRunPending || commitPending || deleteBatchPending;
  const sectionBusy = deleteRowPending;

  const displayedRows = useMemo(() => {
    const filtered = issuesOnly
      ? activeRows.filter(
          (row) =>
            row.validationStatus === "error" ||
            row.validationStatus === "duplicate",
        )
      : activeRows;
    return filtered.slice(0, 80);
  }, [activeRows, issuesOnly]);

  function downloadErrorReport() {
    if (!activeBatch || activeRows.length === 0) return;
    const problemRows = activeRows.filter(
      (row) =>
        row.validationStatus === "error" ||
        row.validationStatus === "duplicate",
    );
    const lines = [
      "row_number,student_number,first_name,last_name,validation_status,error_message",
      ...problemRows.map((row) =>
        [
          row.rowNumber,
          csvEscape(row.studentNumber ?? ""),
          csvEscape(row.firstName ?? ""),
          csvEscape(row.lastName ?? ""),
          row.validationStatus,
          csvEscape(row.errorMessage ?? ""),
        ].join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n") + "\n"], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `import-errors-${activeBatch.id.slice(0, 8)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const step = activeBatch ? (activeBatch.status === "committed" ? 3 : 2) : 1;
  const batchReviewable = activeBatch?.status === "dry_run" && canManage;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted">
        {[
          { n: 1, label: "Prepare file" },
          { n: 2, label: "Validate upload" },
          { n: 3, label: "Import students" },
        ].map((item) => (
          <span
            key={item.n}
            className={
              step >= item.n
                ? "inline-flex items-center gap-1.5 rounded-full bg-teal/10 px-2.5 py-1 text-teal"
                : "inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-1"
            }
          >
            <span className="font-semibold">{item.n}</span>
            {item.label}
          </span>
        ))}
      </div>

      <p className="max-w-3xl text-sm text-muted">
        Download the template, fill in your students, upload for a check, then
        import when the rows are ready.
      </p>

      <BulkImportFormatGuide
        templateId="students"
        showPhotoNote
        defaultOpen={!activeBatch}
        compact
      />

      {canManage ? (
        <section
          aria-labelledby="student-import-upload-heading"
          className="rounded-lg border border-line bg-paper px-4 py-4"
        >
          <h2
            id="student-import-upload-heading"
            className="text-sm font-medium text-ink"
          >
            Step 2 · Upload for validation
          </h2>
          <p className="mt-1 text-sm text-muted">
            Upload your saved CSV file. We will check each row before import.
          </p>
          <form
            action={dryRunAction}
            className="mt-4 space-y-4"
            onSubmit={() => startNavigation("Checking your file…")}
          >
            <input type="hidden" name="school_id" value={schoolId} />
            <label className="block text-sm">
              <span className="text-muted">CSV file</span>
              <input
                type="file"
                name="file"
                accept=".csv,text/csv"
                required
                className="mt-2 block w-full max-w-lg text-sm text-ink file:mr-3 file:rounded-md file:border file:border-line file:bg-paper-elevated file:px-3 file:py-2 file:font-medium"
              />
            </label>
            <button
              type="submit"
              disabled={dryRunPending}
              className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {dryRunPending ? "Checking file…" : "Validate CSV"}
            </button>
            {dryRunState.error ? (
              <p role="alert" className="text-sm text-red-700">
                {dryRunState.error}
              </p>
            ) : null}
          </form>
        </section>
      ) : (
        <p className="text-sm text-muted">
          Only school owners and admins can import students.
        </p>
      )}

      {activeBatch ? (
        <section
          aria-labelledby="student-import-review-heading"
          className="relative rounded-lg border border-line bg-paper px-4 py-4"
        >
          <LoadingOverlay
            active={sectionBusy}
            scope="section"
            message="Updating rows…"
          />
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2
                id="student-import-review-heading"
                className="text-sm font-medium text-ink"
              >
                {activeBatch.status === "committed"
                  ? "Step 3 · Imported"
                  : "Validation results"}
              </h2>
              <p className="mt-1 text-sm text-muted">
                File:{" "}
                <span className="font-medium text-ink">
                  {activeBatch.filename}
                </span>
              </p>
            </div>
            {batchReviewable ? (
              <form
                action={deleteBatchAction}
                onSubmit={() => startNavigation("Removing upload…")}
              >
                <input type="hidden" name="school_id" value={schoolId} />
                <input type="hidden" name="batch_id" value={activeBatch.id} />
                <button
                  type="submit"
                  disabled={deleteBatchPending}
                  className="rounded-md border border-line px-3 py-1.5 text-sm text-muted hover:border-red-300 hover:text-red-700"
                >
                  {deleteBatchPending ? "Removing…" : "Discard upload"}
                </button>
              </form>
            ) : null}
          </div>

          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Total rows" value={activeBatch.rowCount} />
            <Stat
              label="Ready to import"
              value={activeBatch.validCount}
              accent
            />
            <Stat
              label="Need attention"
              value={activeBatch.errorCount + activeBatch.duplicateCount}
              warn={activeBatch.errorCount + activeBatch.duplicateCount > 0}
            />
            {activeBatch.status === "committed" ? (
              <Stat label="Imported" value={activeBatch.importedCount} accent />
            ) : null}
          </dl>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {activeRows.some(
              (r) =>
                r.validationStatus === "error" ||
                r.validationStatus === "duplicate",
            ) ? (
              <button
                type="button"
                onClick={downloadErrorReport}
                className="rounded-md border border-line px-3 py-1.5 text-sm text-ink hover:border-teal"
              >
                Download rows with issues
              </button>
            ) : null}
            {activeRows.length > 0 ? (
              <label className="flex items-center gap-2 text-sm text-muted">
                <input
                  type="checkbox"
                  checked={issuesOnly}
                  onChange={(event) => setIssuesOnly(event.target.checked)}
                  className="rounded border-line"
                />
                Show only rows that need attention
              </label>
            ) : null}
          </div>

          {displayedRows.length > 0 ? (
            <ul className="mt-4 max-h-96 divide-y divide-line/70 overflow-auto rounded-md border border-line text-sm">
              {displayedRows.map((row) => (
                <li key={row.id} className="px-3 py-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <span className="font-medium text-ink">
                          Row {row.rowNumber}
                        </span>
                        <span className="text-muted">
                          {row.studentNumber ?? "—"} · {row.firstName ?? ""}{" "}
                          {row.lastName ?? ""}
                        </span>
                        <StatusPill status={row.validationStatus} />
                      </div>
                      {row.guardianLabel ? (
                        <p className="mt-0.5 text-xs text-muted">
                          {row.guardianLabel}
                        </p>
                      ) : null}
                      {row.errorMessage ? (
                        <p className="mt-1 text-red-700">{row.errorMessage}</p>
                      ) : null}
                    </div>
                    {batchReviewable ? (
                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => setEditRow(row)}
                          className="rounded border border-line px-2 py-1 text-xs font-medium text-ink hover:border-teal"
                        >
                          Edit
                        </button>
                        <form action={deleteRowAction}>
                          <input
                            type="hidden"
                            name="school_id"
                            value={schoolId}
                          />
                          <input
                            type="hidden"
                            name="batch_id"
                            value={activeBatch.id}
                          />
                          <input type="hidden" name="row_id" value={row.id} />
                          <button
                            type="submit"
                            disabled={deleteRowPending}
                            className="rounded border border-line px-2 py-1 text-xs font-medium text-muted hover:border-red-300 hover:text-red-700"
                          >
                            Remove
                          </button>
                        </form>
                      </div>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : issuesOnly && activeRows.length > 0 ? (
            <p className="mt-4 text-sm text-teal">
              All rows are ready to import.
            </p>
          ) : null}

          {activeRows.length > displayedRows.length ? (
            <p className="mt-2 text-sm text-muted">
              Showing {displayedRows.length} of{" "}
              {issuesOnly
                ? activeRows.filter(
                    (r) =>
                      r.validationStatus === "error" ||
                      r.validationStatus === "duplicate",
                  ).length
                : activeRows.length}{" "}
              rows.
            </p>
          ) : null}

          {canManage &&
          activeBatch.status === "dry_run" &&
          activeBatch.validCount > 0 ? (
            <section className="mt-6 border-t border-line pt-4">
              <h3 className="text-sm font-medium text-ink">Confirm import</h3>
              <p className="mt-1 text-sm text-muted">
                This will add {activeBatch.validCount} student
                {activeBatch.validCount === 1 ? "" : "s"} to your school.
              </p>
              <form
                action={commitAction}
                className="mt-3"
                onSubmit={() => startNavigation("Importing students…")}
              >
                <input type="hidden" name="school_id" value={schoolId} />
                <input type="hidden" name="batch_id" value={activeBatch.id} />
                <button
                  type="submit"
                  disabled={commitPending}
                  className="rounded-md bg-ink px-4 py-2 text-sm font-medium text-paper-elevated disabled:opacity-60"
                >
                  {commitPending
                    ? "Importing…"
                    : `Import ${activeBatch.validCount} student${activeBatch.validCount === 1 ? "" : "s"}`}
                </button>
                {commitState.error ? (
                  <p role="alert" className="mt-3 text-sm text-red-700">
                    {commitState.error}
                  </p>
                ) : null}
                {commitState.success ? (
                  <p role="status" className="mt-3 text-sm text-teal">
                    {commitState.success}
                  </p>
                ) : null}
              </form>
            </section>
          ) : null}
        </section>
      ) : null}

      {editRow ? (
        <ImportRowEditDialog
          schoolId={schoolId}
          row={editRow}
          open
          onClose={() => setEditRow(null)}
        />
      ) : null}

      {batches.length > 0 ? (
        <section aria-labelledby="student-import-history-heading">
          <h2
            id="student-import-history-heading"
            className="text-xs font-semibold tracking-wide text-muted uppercase"
          >
            Previous uploads
          </h2>
          <ul className="mt-2 divide-y divide-line/70 rounded-md border border-line text-sm">
            {batches.map((batch) => (
              <li key={batch.id} className="px-3 py-2">
                <a
                  href={`/school/students?school=${schoolId}&section=import&import=${batch.id}`}
                  className="font-medium text-teal no-underline hover:underline"
                >
                  {batch.filename}
                </a>
                <span className="ml-2 text-muted">
                  {batch.status === "committed" ? "Imported" : "In review"} ·{" "}
                  {batch.validCount}/{batch.rowCount} ready
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <LoadingOverlay
        active={pageBusy}
        scope="fullscreen"
        message={
          dryRunPending
            ? "Checking your file…"
            : commitPending
              ? "Importing students…"
              : "Please wait…"
        }
      />
    </div>
  );
}

function Stat({
  label,
  value,
  accent,
  warn,
}: {
  label: string;
  value: string | number;
  accent?: boolean;
  warn?: boolean;
}) {
  return (
    <div className="rounded-md bg-paper-elevated px-3 py-2">
      <dt className="text-[0.65rem] font-medium tracking-wide text-muted uppercase">
        {label}
      </dt>
      <dd
        className={
          warn
            ? "mt-0.5 text-lg font-semibold text-red-700"
            : accent
              ? "mt-0.5 text-lg font-semibold text-teal"
              : "mt-0.5 text-lg font-semibold text-ink"
        }
      >
        {value}
      </dd>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const label =
    status === "valid"
      ? "Ready"
      : status === "imported"
        ? "Imported"
        : status === "duplicate"
          ? "Duplicate"
          : status === "error"
            ? "Needs fix"
            : status;
  const tone =
    status === "valid" || status === "imported"
      ? "bg-teal/10 text-teal"
      : status === "duplicate"
        ? "bg-amber-100 text-amber-900"
        : "bg-red-50 text-red-800";
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[0.65rem] font-semibold ${tone}`}
    >
      {label}
    </span>
  );
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}
