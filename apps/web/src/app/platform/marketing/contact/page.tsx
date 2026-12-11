import { MarketingInboundListPage } from "@/features/platform/marketing-inbound/list-page";

export default function PlatformMarketingContactPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <MarketingInboundListPage
      title="Contact messages"
      description="Inbound messages from the public contact form."
      kind="contact"
      searchParams={searchParams}
      detailBasePath="/platform/marketing/contact"
    />
  );
}
