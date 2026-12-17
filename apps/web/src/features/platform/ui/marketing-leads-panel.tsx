import Link from "next/link";

import { ConsoleEmptyPlaceholder } from "@/components/ui/console-empty-placeholder";

import { marketingLeadKindLabel, marketingLeadStatusLabel } from "@/features/marketing-inbound/labels";
import type { MarketingLeadEmailPreview } from "@/features/marketing-inbound/lead-email-preview";
import type { MarketingLeadRow } from "@/features/marketing-inbound/types";
import type { StudioRenderContext } from "@/features/platform/marketing-studio/studio-types";
import {
  MarketingLeadEmailPreviewPanel,
  MarketingLeadRegisterInstitutionPanel,
  MarketingLeadStatusForm,
} from "@/features/platform/ui/marketing-leads-client";

export function MarketingLeadsTable({ leads, detailBasePath }: { leads: MarketingLeadRow[]; detailBasePath: string }) {
  if (leads.length === 0) {
    return (
      <div className="mt-6">
        <ConsoleEmptyPlaceholder title="No requests yet" description="When visitors submit this form on the public site, entries will show here." />
      </div>
    );
  }

  return (
    <div className="mt-6 overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-line bg-paper-elevated/80 text-xs uppercase tracking-wide text-muted">
          <tr>
            <th className="px-4 py-3 font-semibold">Received</th>
            <th className="px-4 py-3 font-semibold">Contact</th>
            <th className="px-4 py-3 font-semibold">School</th>
            <th className="px-4 py-3 font-semibold">Status</th>
            <th className="px-4 py-3 font-semibold">Type</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {leads.map((lead) => (
            <tr key={lead.id} className="hover:bg-paper-elevated/50">
              <td className="px-4 py-3 whitespace-nowrap text-muted">{new Date(lead.createdAt).toLocaleString()}</td>
              <td className="px-4 py-3">
                <Link href={`${detailBasePath}/${lead.id}`} className="cursor-pointer font-medium text-ink underline-offset-2 hover:underline">
                  {lead.contactName ?? lead.contactEmail}
                </Link>
                <p className="text-xs text-muted">{lead.contactEmail}</p>
              </td>
              <td className="px-4 py-3 text-muted">{lead.schoolName ?? "—"}</td>
              <td className="px-4 py-3">{marketingLeadStatusLabel[lead.status]}</td>
              <td className="px-4 py-3 text-xs text-muted">{marketingLeadKindLabel[lead.kind]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function MarketingLeadDetail({
  lead,
  backHref,
  emailPreview,
  emailRenderContext,
  canRegisterInstitution,
}: {
  lead: MarketingLeadRow;
  backHref: string;
  emailPreview: MarketingLeadEmailPreview;
  emailRenderContext: StudioRenderContext;
  canRegisterInstitution: boolean;
}) {
  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_1fr]">
      <section className="rounded-xl border border-line bg-paper-elevated p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-teal">{marketingLeadKindLabel[lead.kind]}</p>
        <h2 className="mt-2 text-xl font-semibold text-ink">{lead.contactName ?? lead.contactEmail}</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div>
            <dt className="text-muted">Email</dt>
            <dd>
              <a href={`mailto:${lead.contactEmail}`} className="text-ink">
                {lead.contactEmail}
              </a>
            </dd>
          </div>
          {lead.contactPhone ? (
            <div>
              <dt className="text-muted">Phone</dt>
              <dd>{lead.contactPhone}</dd>
            </div>
          ) : null}
          {lead.schoolName ? (
            <div>
              <dt className="text-muted">School</dt>
              <dd>{lead.schoolName}</dd>
            </div>
          ) : null}
          {lead.city ? (
            <div>
              <dt className="text-muted">City</dt>
              <dd>{lead.city}</dd>
            </div>
          ) : null}
          {lead.subject ? (
            <div>
              <dt className="text-muted">Subject</dt>
              <dd>{lead.subject}</dd>
            </div>
          ) : null}
          {lead.message ? (
            <div>
              <dt className="text-muted">Message</dt>
              <dd className="whitespace-pre-wrap">{lead.message}</dd>
            </div>
          ) : null}
          {Object.keys(lead.payload).length > 0 ? (
            <div>
              <dt className="text-muted">Extra fields</dt>
              <dd>
                <pre className="mt-1 overflow-x-auto rounded-lg bg-paper p-3 text-xs">{JSON.stringify(lead.payload, null, 2)}</pre>
              </dd>
            </div>
          ) : null}
          <div>
            <dt className="text-muted">Source</dt>
            <dd>{lead.sourcePath ?? "—"}</dd>
          </div>
        </dl>
        <p className="mt-6">
          <Link href={backHref} className="cursor-pointer text-sm font-medium text-teal">
            ← Back to list
          </Link>
        </p>
      </section>

      <section className="space-y-6">
        <MarketingLeadRegisterInstitutionPanel lead={lead} emailRenderContext={emailRenderContext} canRegister={canRegisterInstitution} />
        <MarketingLeadStatusForm lead={lead} />
        <MarketingLeadEmailPreviewPanel lead={lead} preview={emailPreview} />
      </section>
    </div>
  );
}
