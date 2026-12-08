import { MarketingInboundListPage } from "@/features/platform/marketing-inbound/list-page";

export default function PlatformDemoBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <MarketingInboundListPage
      title="Demo & calendar bookings"
      description="Submissions from the Book a demo hour calendar on the public site."
      kind="demo_booking"
      searchParams={searchParams}
      detailBasePath="/platform/marketing/demo-bookings"
    />
  );
}
