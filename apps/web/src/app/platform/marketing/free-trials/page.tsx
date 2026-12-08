import { MarketingInboundListPage } from "@/features/platform/marketing-inbound/list-page";

export default function PlatformFreeTrialsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <MarketingInboundListPage
      title="Free trial requests"
      description="Requests from /free-trial including optional demo scheduling preferences."
      kind="free_trial"
      searchParams={searchParams}
      detailBasePath="/platform/marketing/free-trials"
    />
  );
}
