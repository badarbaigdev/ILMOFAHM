"use client";

import { PersonAvatar } from "@/features/schools/ui/data-table";
import { SchoolLogo } from "@/features/schools/ui/school-logo";

import type { SchoolDesignIncludeId } from "@/features/schools/design-studio/types";

export type SchoolIdCardProps = {
  schoolName: string;
  schoolLogoUrl?: string | null;
  schoolContact?: string | null;
  personName: string;
  personPhotoUrl?: string | null;
  roleLabel: "Student" | "Guardian" | "Teacher";
  idLabel: string;
  idValue: string;
  detailLabel: string;
  detailValue: string;
  /** When set (Design studio), controls which blocks appear on the printed card. */
  layoutIncludes?: Partial<Record<SchoolDesignIncludeId, boolean>> | null;
};

/**
 * Credit-card sized printable ID. Screen chrome (print button) is hidden in print.
 */
export function SchoolIdCard({
  schoolName,
  schoolLogoUrl,
  schoolContact,
  personName,
  personPhotoUrl,
  roleLabel,
  idLabel,
  idValue,
  detailLabel,
  detailValue,
  layoutIncludes = null,
}: SchoolIdCardProps) {
  const show = (id: SchoolDesignIncludeId) => (layoutIncludes ? Boolean(layoutIncludes[id]) : true);

  return (
    <div className="school-id-card-root">
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          .school-id-card-root,
          .school-id-card-root * {
            visibility: visible !important;
          }
          .school-id-card-root {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 0;
            background: white;
          }
          .school-id-card-chrome {
            display: none !important;
          }
          .school-id-card-face {
            box-shadow: none !important;
            border-color: #ccc !important;
            break-inside: avoid;
            page-break-inside: avoid;
          }
        }
      `}</style>

      <div className="school-id-card-chrome print:hidden mb-6 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => window.print()} className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white">
          Print
        </button>
        <p className="text-sm text-muted">Use your browser print dialog. Landscape is optional for a single card.</p>
      </div>

      <article
        className="school-id-card-face print:block mx-auto w-[85.6mm] max-w-full overflow-hidden rounded-2xl border border-line bg-paper-elevated shadow-sm"
        style={{ aspectRatio: "85.6 / 53.98" }}
        aria-label={`${roleLabel} ID card for ${personName}`}
      >
        <div className="flex h-full flex-col">
          <header className="flex items-center gap-2.5 border-b border-line bg-[#f4f7f8] px-3 py-2">
            {show("school_logo") ? <SchoolLogo schoolName={schoolName} logoUrl={schoolLogoUrl} size="sm" /> : null}
            <div className="min-w-0">
              {show("school_name") || show("brand_display_name") ? (
                <p className="truncate text-[0.7rem] font-semibold tracking-wide text-ink uppercase">{schoolName}</p>
              ) : null}
              {show("role_label") ? <p className="text-[0.65rem] text-muted">{roleLabel} identity card</p> : null}
            </div>
          </header>

          <div className="flex flex-1 items-stretch gap-3 px-3 py-2.5">
            {show("person_photo") ? (
              <div className="flex shrink-0 items-center">
                <PersonAvatar name={personName} photoUrl={personPhotoUrl} size="lg" className="!h-[22mm] !w-[18mm] !rounded-md border border-line" />
              </div>
            ) : null}

            <div className="min-w-0 flex-1 space-y-1.5 self-center">
              {show("person_name") ? (
                <div>
                  <p className="text-[0.6rem] tracking-wide text-muted uppercase">Name</p>
                  <p className="truncate text-sm font-semibold text-ink">{personName}</p>
                </div>
              ) : null}
              <div className="grid grid-cols-2 gap-2">
                {show("id_number") ? (
                  <div>
                    <p className="text-[0.6rem] tracking-wide text-muted uppercase">{idLabel}</p>
                    <p className="truncate text-xs font-medium text-teal">{idValue}</p>
                  </div>
                ) : null}
                <div>
                  <p className="text-[0.6rem] tracking-wide text-muted uppercase">{detailLabel}</p>
                  <p className="truncate text-xs text-ink">{detailValue}</p>
                </div>
              </div>
              {show("role_label") ? (
                <p className="inline-flex rounded bg-teal/10 px-1.5 py-0.5 text-[0.6rem] font-semibold tracking-wide text-teal uppercase">
                  {roleLabel}
                </p>
              ) : null}
            </div>
          </div>

          {schoolContact && (show("phone") || show("email") || show("campus_address")) ? (
            <footer className="border-t border-line px-3 py-1.5">
              <p className="truncate text-[0.6rem] text-muted">{schoolContact}</p>
            </footer>
          ) : null}
        </div>
      </article>
    </div>
  );
}
