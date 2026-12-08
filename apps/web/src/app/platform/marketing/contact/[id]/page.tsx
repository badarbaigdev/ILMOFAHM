import { notFound } from "next/navigation";

import { getMarketingLead } from "@/features/marketing-inbound/queries";
import { getEmailTemplate } from "@/features/platform/marketing-studio/email-templates";
import { requirePlatformOperatorPage } from "@/features/platform/operator/require-operator";
import { MarketingLeadDetail } from "@/features/platform/ui/marketing-leads-panel";

export default async function ContactLeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requirePlatformOperatorPage(
    "platform.marketing.read",
  );
  const lead = await getMarketingLead(supabase, id);
  if (!lead || lead.kind !== "contact") {
    notFound();
  }
  const template = getEmailTemplate("contact_reply");
  const emailHtml = template?.render({
    recipientName: lead.contactName ?? lead.contactEmail,
  });

  return (
    <main className="w-full max-w-none px-3 py-6 sm:px-4 lg:px-5">
      <MarketingLeadDetail
        lead={lead}
        backHref="/platform/marketing/contact"
        emailHtml={emailHtml}
      />
    </main>
  );
}
