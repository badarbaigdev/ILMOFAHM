import { SubTabs } from "@/components/ui/sub-tabs";
import { listMarketingLeads } from "@/features/marketing-inbound/queries";
import type { MarketingLeadKind } from "@/features/marketing-inbound/types";
import { MARKETING_LEAD_STATUSES } from "@/features/marketing-inbound/types";
import { marketingLeadStatusLabel } from "@/features/marketing-inbound/labels";
import { requirePlatformOperatorPage } from "@/features/platform/operator/require-operator";
import { platformOperatorHasPermission } from "@/features/platform/operator/permissions";
import { MarketingLeadRegisterDialog } from "@/features/platform/ui/marketing-leads-client";
import { MarketingLeadsTable } from "@/features/platform/ui/marketing-leads-panel";

const STATUS_TABS = [
  { id: "all", label: "All" },
  ...MARKETING_LEAD_STATUSES.map((s) => ({
    id: s,
    label: marketingLeadStatusLabel[s],
  })),
];

export async function MarketingInboundListPage({
  title,
  description,
  kind,
  searchParams,
  detailBasePath,
}: {
  title: string;
  description: string;
  kind: MarketingLeadKind;
  searchParams: Promise<{ status?: string }>;
  detailBasePath: string;
}) {
  const params = await searchParams;
  const statusParam = params.status?.trim() || "all";
  const statusFilter = STATUS_TABS.some((t) => t.id === statusParam) ? statusParam : "all";

  const { supabase } = await requirePlatformOperatorPage("platform.marketing.read");
  const canManage = platformOperatorHasPermission("platform.marketing.manage");

  let leads;
  try {
    leads = await listMarketingLeads(supabase, {
      kind,
      status: statusFilter === "all" ? "all" : (statusFilter as (typeof MARKETING_LEAD_STATUSES)[number]),
    });
  } catch {
    return (
      <main className="w-full max-w-none px-3 py-6 sm:px-4 lg:px-5">
        <h1 className="text-2xl font-semibold text-ink">{title}</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load submissions.
        </p>
      </main>
    );
  }

  return (
    <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
      <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-teal uppercase">Marketing inbound</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">{title}</h1>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted">{description}</p>
        <MarketingLeadRegisterDialog kind={kind} canManage={canManage} />
      </div>

      <div className="mt-6">
        <SubTabs
          items={STATUS_TABS.map((t) => ({
            id: t.id,
            label: t.label,
            href: `?status=${t.id}`,
          }))}
          activeId={statusFilter}
        />
      </div>

      <MarketingLeadsTable leads={leads} detailBasePath={detailBasePath} />
    </main>
  );
}
