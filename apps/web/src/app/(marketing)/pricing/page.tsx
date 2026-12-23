import type { Metadata } from "next";
import Link from "next/link";

import { MarketingDarkHero } from "@/components/marketing/MarketingDarkHero";
import { MarketingPlanPricingGrid } from "@/components/marketing/MarketingPlanPricingGrid";
import { accentButtonClass } from "@/components/marketing/form-styles";
import { buildPublicMarketingPlanCards, loadPublicMarketingPricing } from "@/features/marketing/load-public-pricing";
import { pricingPage } from "@/features/marketing/pricing";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Pricing",
  description: "ILMOFAHM PKR pricing — Basic, Standard, Premium, and Business by active students, plus Custom enterprise quotes. 15-day free trial.",
};

export default async function PricingPage() {
  let plans;
  try {
    const supabase = await createServerSupabaseClient();
    plans = await loadPublicMarketingPricing(supabase);
  } catch {
    plans = buildPublicMarketingPlanCards([]);
  }

  return (
    <main id="main-content" tabIndex={-1} className="outline-none">
      <MarketingDarkHero
        title={pricingPage.heading}
        lead={pricingPage.lead}
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Pricing" }]}
        showActions={false}
        compact
        actions={
          <div className="flex flex-wrap gap-3">
            <Link href="/free-trial" className={accentButtonClass}>
              Start 15-day trial
            </Link>
            <Link
              href="/features"
              className="inline-flex items-center rounded-xl border border-white/35 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              See plan features
            </Link>
          </div>
        }
      />

      <section className="bg-paper py-10 sm:py-12">
        <div className="mx-auto w-full max-w-6xl px-6 sm:px-10">
          <MarketingPlanPricingGrid plans={plans} />
        </div>
      </section>

      <section className="bg-ink py-10 text-center text-paper-elevated sm:py-12">
        <div className="mx-auto max-w-2xl px-6">
          <h2 className="font-display text-2xl sm:text-3xl">See the product before you decide</h2>
          <p className="mt-3 text-sm text-white/75">Book a live walkthrough, then start your 15-day evaluation school.</p>
          <Link href="/free-trial" className={[accentButtonClass, "mt-6 inline-flex"].join(" ")}>
            Request free trial
          </Link>
        </div>
      </section>
    </main>
  );
}
