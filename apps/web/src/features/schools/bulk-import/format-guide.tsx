"use client";

import { useMemo } from "react";

import { splitCsvLine } from "@/features/schools/bulk-import/csv";
import {
  type BulkImportColumnGroup,
  type BulkImportTemplate,
  type BulkImportTemplateId,
  getBulkImportTemplate,
} from "@/features/schools/bulk-import/templates";
import {
  SCHOOL_MEDIA_HELP_TEXT,
  SCHOOL_MEDIA_PHOTO_BULK_NOTE,
} from "@/features/schools/media/file";

type Props = {
  templateId: BulkImportTemplateId;
  showPhotoNote?: boolean;
  /** Open the reference panel by default (student import). */
  defaultOpen?: boolean;
  /** Table + download only; hides long column dictionary. */
  compact?: boolean;
};

function downloadTemplateCsv(template: BulkImportTemplate) {
  const blob = new Blob([template.csv + "\n"], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = template.fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function ColumnList({
  columns,
}: {
  columns: BulkImportColumnGroup["columns"];
}) {
  return (
    <ul className="mt-2 space-y-3 text-sm">
      {columns.map((col) => (
        <li key={col.header}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-ink">{col.header}</span>
            {col.required ? (
              <span className="rounded bg-teal/10 px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-teal">
                Required
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-muted">{col.description}</p>
        </li>
      ))}
    </ul>
  );
}

export function BulkImportFormatGuide({
  templateId,
  showPhotoNote = false,
  defaultOpen = false,
  compact = false,
}: Props) {
  const template = getBulkImportTemplate(templateId);

  const preview = useMemo(() => {
    const lines = template.csv.split("\n").filter(Boolean);
    const headers = splitCsvLine(lines[0] ?? "");
    const rows = lines.slice(1).map((line) => splitCsvLine(line));
    return { headers, rows };
  }, [template.csv]);

  const columnGroups =
    template.columnGroups && template.columnGroups.length > 0
      ? template.columnGroups
      : [{ title: "Columns", columns: template.columns }];

  const extraNotes = template.extraNotes?.filter(
    (note) => !showPhotoNote || !/photo/i.test(note),
  );

  return (
    <details
      open={defaultOpen}
      className="rounded-lg border border-line bg-paper-elevated"
    >
      <summary className="cursor-pointer list-none px-4 py-3 marker:content-none [&::-webkit-details-marker]:hidden">
        <span className="text-sm font-medium text-teal">
          Step 1 · Download template
        </span>
        <span className="mt-0.5 block text-xs font-normal text-muted">
          Use the template below. In Excel, save as CSV UTF-8 before uploading.
        </span>
      </summary>

      <div className="border-t border-line px-4 py-4">
        <p className="text-sm text-muted">{template.intro}</p>

        {!compact ? (
          <ol className="mt-4 space-y-2 rounded-md border border-line bg-paper px-3 py-3 text-sm text-muted">
            <li className="flex gap-2">
              <span className="font-semibold text-teal">1.</span>
              <span>Download the template or copy the example table.</span>
            </li>
            <li className="flex gap-2">
              <span className="font-semibold text-teal">2.</span>
              <span>Fill your rows. Do not change the header names.</span>
            </li>
            <li className="flex gap-2">
              <span className="font-semibold text-teal">3.</span>
              <span>
                In Excel:{" "}
                <strong className="font-medium text-ink">
                  File → Save As → CSV UTF-8
                </strong>
                . Upload only{" "}
                <strong className="font-medium text-ink">.csv</strong> (not
                .xlsx).
              </span>
            </li>
          </ol>
        ) : null}

        {showPhotoNote ? (
          <p className="mt-4 rounded-md bg-[#f0f7f5] px-3 py-2 text-sm text-muted">
            {SCHOOL_MEDIA_PHOTO_BULK_NOTE} {SCHOOL_MEDIA_HELP_TEXT}.
          </p>
        ) : null}

        {!compact
          ? extraNotes?.map((note) => (
              <p key={note} className="mt-3 text-sm text-muted">
                {note}
              </p>
            ))
          : null}

        <div className="mt-4">
          <button
            type="button"
            onClick={() => downloadTemplateCsv(template)}
            className="rounded-md border border-teal/40 bg-teal/5 px-4 py-2 text-sm font-medium text-teal hover:bg-teal/10"
          >
            Download CSV template
          </button>
        </div>

        <h3 className="mt-6 text-xs font-semibold tracking-wide text-ink uppercase">
          Example rows
        </h3>
        <div className="mt-2 overflow-x-auto rounded-md border border-line">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[#eef5f3] text-[0.7rem] font-semibold text-ink">
              <tr>
                {preview.headers.map((header) => (
                  <th key={header} className="whitespace-nowrap px-2 py-2">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {preview.rows.map((row, rowIndex) => (
                <tr key={rowIndex} className="border-t border-line">
                  {preview.headers.map((header, colIndex) => (
                    <td
                      key={`${rowIndex}-${header}`}
                      className="max-w-[10rem] truncate px-2 py-1.5 text-xs text-muted"
                      title={row[colIndex] ?? ""}
                    >
                      {row[colIndex] ?? ""}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!compact ? (
          <div className="mt-6 space-y-6">
            {columnGroups.map((group) => (
              <div key={group.title}>
                <h3 className="text-xs font-semibold tracking-wide text-ink uppercase">
                  {group.title}
                </h3>
                {group.description ? (
                  <p className="mt-1 text-sm text-muted">{group.description}</p>
                ) : null}
                <ColumnList columns={group.columns} />
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </details>
  );
}
