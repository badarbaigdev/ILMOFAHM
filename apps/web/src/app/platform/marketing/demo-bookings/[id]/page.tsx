import { notFound } from "next/navigation";

import { getMarketingLead } from "@/features/marketing-inbound/queries";
import { getEmailTemplate } from "@/features/platform/marketing-studio/email-templates";
import { loadMarketingStudioRenderContext } from "@/features/platform/marketing-studio/studio-settings-store";
import { requirePlatformOperatorPage } from "@/features/platform/operator/require-operator";
import { MarketingLeadDetail } from "@/features/platform/ui/marketing-leads-panel";

export default async function DemoBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requirePlatformOperatorPage(
    "platform.marketing.read",
  );
  const lead = await getMarketingLead(supabase, id);
  if (!lead || lead.kind !== "demo_booking") {
    notFound();
  }
  const renderContext = await loadMarketingStudioRenderContext(supabase);
  const template = getEmailTemplate("demo_confirmation");
  const emailHtml = template?.render(
    {
      recipientName: lead.contactName ?? lead.contactEmail,
      schoolName: lead.schoolName ?? undefined,
      demoSlot:
        typeof lead.payload.preferredTime === "string"
          ? lead.payload.preferredTime
          : undefined,
    },
    renderContext,
  );

  return (
    <main className="w-full max-w-none px-3 py-6 sm:px-4 lg:px-5">
      <MarketingLeadDetail
        lead={lead}
        backHref="/platform/marketing/demo-bookings"
        emailHtml={emailHtml}
      />
    </main>
  );
}
