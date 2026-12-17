import { notFound } from "next/navigation";

import { buildMarketingLeadEmailPreview } from "@/features/marketing-inbound/lead-email-preview";
import { getMarketingLead } from "@/features/marketing-inbound/queries";
import { loadMarketingStudioRenderContext } from "@/features/platform/marketing-studio/studio-settings-store";
import { platformOperatorHasPermission } from "@/features/platform/operator/permissions";
import { requirePlatformOperatorPage } from "@/features/platform/operator/require-operator";
import { MarketingLeadDetail } from "@/features/platform/ui/marketing-leads-panel";

export default async function DemoBookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requirePlatformOperatorPage("platform.marketing.read");
  const canRegisterInstitution = platformOperatorHasPermission("platform.applications.manage");
  const lead = await getMarketingLead(supabase, id);
  if (!lead || lead.kind !== "demo_booking") {
    notFound();
  }
  const renderContext = await loadMarketingStudioRenderContext(supabase);
  const emailPreview = buildMarketingLeadEmailPreview(lead, renderContext);

  return (
    <main className="w-full max-w-none px-3 py-6 sm:px-4 lg:px-5">
      <MarketingLeadDetail
        lead={lead}
        backHref="/platform/marketing/demo-bookings"
        emailPreview={emailPreview}
        emailRenderContext={renderContext}
        canRegisterInstitution={canRegisterInstitution}
      />
    </main>
  );
}
