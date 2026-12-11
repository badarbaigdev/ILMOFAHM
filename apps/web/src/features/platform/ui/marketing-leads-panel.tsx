import Link from "next/link";

import { ConsoleEmptyPlaceholder } from "@/components/ui/console-empty-placeholder";
import { EmailHtmlPreview } from "@/components/ui/email-html-preview";

import {
  marketingLeadKindLabel,
  marketingLeadStatusLabel,
} from "@/features/marketing-inbound/labels";
import type { MarketingLeadRow } from "@/features/marketing-inbound/types";
import { updateMarketingLeadStatusAction } from "@/features/marketing-inbound/operator-actions";
import { MARKETING_LEAD_STATUSES } from "@/features/marketing-inbound/types";

export function MarketingLeadsTable({
  leads,
  detailBasePath,
}: {
  leads: MarketingLeadRow[];
  detailBasePath: string;
}) {
  if (leads.length === 0) {
    return (
      <div className="mt-6">
        <ConsoleEmptyPlaceholder
          title="No requests yet"
          description="When visitors submit this form on the public site, entries will show here."
        />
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
              <td className="px-4 py-3 whitespace-nowrap text-muted">
                {new Date(lead.createdAt).toLocaleString()}
              </td>
              <td className="px-4 py-3">
                <Link
                  href={`${detailBasePath}/${lead.id}`}
                  className="font-medium text-ink underline-offset-2 hover:underline"
                >
                  {lead.contactName ?? lead.contactEmail}
                </Link>
                <p className="text-xs text-muted">{lead.contactEmail}</p>
              </td>
              <td className="px-4 py-3 text-muted">{lead.schoolName ?? "—"}</td>
              <td className="px-4 py-3">
                {marketingLeadStatusLabel[lead.status]}
              </td>
              <td className="px-4 py-3 text-xs text-muted">
                {marketingLeadKindLabel[lead.kind]}
              </td>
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
  emailHtml,
}: {
  lead: MarketingLeadRow;
  backHref: string;
  emailHtml?: string;
}) {
  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_1fr]">
      <section className="rounded-xl border border-line bg-paper-elevated p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-teal">
          {marketingLeadKindLabel[lead.kind]}
        </p>
        <h2 className="mt-2 text-xl font-semibold text-ink">
          {lead.contactName ?? lead.contactEmail}
        </h2>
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
                <pre className="mt-1 overflow-x-auto rounded-lg bg-paper p-3 text-xs">
                  {JSON.stringify(lead.payload, null, 2)}
                </pre>
              </dd>
            </div>
          ) : null}
          <div>
            <dt className="text-muted">Source</dt>
            <dd>{lead.sourcePath ?? "—"}</dd>
          </div>
        </dl>
        <p className="mt-6">
          <Link href={backHref} className="text-sm font-medium text-teal">
            ← Back to list
          </Link>
        </p>
      </section>

      <section className="space-y-6">
        <form
          action={updateMarketingLeadStatusAction}
          className="rounded-xl border border-line bg-paper-elevated p-5"
        >
          <h3 className="font-semibold text-ink">Update status</h3>
          <input type="hidden" name="leadId" value={lead.id} />
          <label className="mt-3 block text-sm">
            Status
            <select
              name="status"
              defaultValue={lead.status}
              className="mt-1 w-full rounded-lg border border-line px-3 py-2"
            >
              {MARKETING_LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {marketingLeadStatusLabel[s]}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-3 block text-sm">
            Operator notes
            <textarea
              name="operatorNotes"
              defaultValue={lead.operatorNotes ?? ""}
              className="mt-1 min-h-24 w-full rounded-lg border border-line px-3 py-2"
            />
          </label>
          <button
            type="submit"
            className="mt-4 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white"
          >
            Save
          </button>
        </form>

        {emailHtml ? (
          <div className="rounded-xl border border-line bg-paper-elevated p-5">
            <h3 className="font-semibold text-ink">Reply email</h3>
            <p className="mt-1 text-sm text-muted">
              Branded message ready to send to {lead.contactEmail}. Uses saved
              settings from Design studio → Email.
            </p>
            <EmailHtmlPreview
              title="Email preview"
              html={emailHtml}
              className="mt-3 w-full"
            />
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-medium text-teal">
                HTML source
              </summary>
              <textarea
                readOnly
                className="mt-2 max-h-64 w-full overflow-auto font-mono text-xs"
                rows={12}
                value={emailHtml}
              />
            </details>
          </div>
        ) : (
          <div className="rounded-xl border border-line bg-paper-elevated p-5">
            <h3 className="font-semibold text-ink">Reply email</h3>
            <ConsoleEmptyPlaceholder
              title="Email preview"
              description="Save email layout in Design studio → Email to generate branded replies here."
              minHeight="10rem"
            />
          </div>
        )}
      </section>
    </div>
  );
}
