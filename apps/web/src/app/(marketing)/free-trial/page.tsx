import type { Metadata } from "next";

import { FreeTrialForm } from "@/components/marketing/FreeTrialForm";
import { MarketingDarkHero } from "@/components/marketing/MarketingDarkHero";
import { MarketingFormCard } from "@/components/marketing/MarketingFormCard";
import { MarketingLeadSidebar } from "@/components/marketing/MarketingLeadSidebar";
import { MarketingStepCards } from "@/components/marketing/MarketingStepCards";
import { marketingOnboardingSteps } from "@/features/marketing/content";
import { freeTrialPageContent } from "@/features/marketing/free-trial-content";
import { brand } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Free trial",
  description: `Start a guided demo and one-month ${brand.productName} trial for your school.`,
};

export default function FreeTrialPage() {
  return (
    <main id="main-content" tabIndex={-1} className="outline-none">
      <MarketingDarkHero
        title={freeTrialPageContent.heading}
        lead={freeTrialPageContent.lead}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Free trial" },
        ]}
        showActions
        compact
      />
      <MarketingStepCards steps={marketingOnboardingSteps} />
      <section className="bg-paper py-10 sm:py-12">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 sm:px-10 lg:grid-cols-[0.85fr_1.15fr]">
          <MarketingLeadSidebar variant="trial" />
          <MarketingFormCard title="Request your free trial">
            <FreeTrialForm />
          </MarketingFormCard>
        </div>
      </section>
    </main>
  );
}