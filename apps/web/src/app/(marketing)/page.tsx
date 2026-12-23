import Link from "next/link";

import { MarketingAtAGlance } from "@/components/marketing/MarketingAtAGlance";
import { MarketingDarkHero } from "@/components/marketing/MarketingDarkHero";
import { MarketingStepCards } from "@/components/marketing/MarketingStepCards";
import { accentOutlineButtonClass } from "@/components/marketing/form-styles";
import { homeContent, marketingCta, marketingOnboardingSteps } from "@/features/marketing/content";
import {
  HeadlinesCarousel,
  NotificationsStrip,
  PublicReviewsSection,
  SchoolLogosRow,
  SchoolShowcaseSlider,
} from "@/features/marketing/public-site/home-sections";
import { isSectionEnabled, loadPublicSitePayload } from "@/features/marketing/public-site/load-payload";
import { calculateMonthlyPlanPrice, formatCalculatorBreakdown, formatPkr, formatPublishedPlanFormula } from "@/features/billing/plan-pricing";
import { buildPublicMarketingPlanCards, loadPublicMarketingPricing } from "@/features/marketing/load-public-pricing";
import { pricingPage } from "@/features/marketing/pricing";
import { brand } from "@/lib/brand";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function HomePage() {
  let publicPayload: Awaited<ReturnType<typeof loadPublicSitePayload>> | null = null;
  try {
    const supabase = await createServerSupabaseClient();
    publicPayload = await loadPublicSitePayload(supabase);
  } catch {
    publicPayload = null;
  }
  const showSection = (key: string) => !publicPayload || isSectionEnabled(publicPayload, key);

  let pricingPreviewPlans = buildPublicMarketingPlanCards([]).filter((p) => p.id === "basic" || p.id === "standard");
  try {
    const supabase = await createServerSupabaseClient();
    const loaded = await loadPublicMarketingPricing(supabase);
    pricingPreviewPlans = loaded.filter((p) => p.id === "basic" || p.id === "standard");
  } catch {
    /* defaults from catalog + DEFAULT_PLAN_PRICING */
  }
  const faqPreview = homeContent.faq.items.slice(0, 2);

  return (
    <main id="main-content" tabIndex={-1} className="outline-none">
      <MarketingDarkHero
        eyebrow={brand.institutionalLabel}
        title={`${brand.productName} — ${brand.tagline}`}
        lead={`${brand.descriptor} ${homeContent.hero.supporting}`}
        showIllustration
        showActions
      />

      <MarketingStepCards steps={marketingOnboardingSteps} />

      {publicPayload && isSectionEnabled(publicPayload, "headlines") ? <HeadlinesCarousel headlines={publicPayload.headlines} /> : null}
      {publicPayload && isSectionEnabled(publicPayload, "notifications") ? <NotificationsStrip notifications={publicPayload.notifications} /> : null}

      {showSection("feature_overview") ? <MarketingAtAGlance /> : null}

      {publicPayload && isSectionEnabled(publicPayload, "school_logos") ? <SchoolLogosRow schools={publicPayload.schools} /> : null}

      {publicPayload && isSectionEnabled(publicPayload, "school_showcase") && publicPayload.settings.showcaseEnabled ? (
        <SchoolShowcaseSlider schools={publicPayload.showcaseSchools} settings={publicPayload.settings} />
      ) : null}

      {publicPayload && isSectionEnabled(publicPayload, "reviews") && publicPayload.settings.reviewsEnabled ? (
        <PublicReviewsSection reviews={publicPayload.reviews} />
      ) : null}

      {showSection("pricing_preview") ? (
        <section aria-labelledby="pricing-preview-heading" className="border-t border-line/80 bg-paper">
          <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-10">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 id="pricing-preview-heading" className="font-display text-2xl tracking-tight text-ink sm:text-3xl">
                  Pricing in PKR
                </h2>
                <p className="mt-2 max-w-xl text-sm text-muted">
                  Monthly base fee plus per active student — see the full calculator on the pricing page.
                </p>
              </div>
              <Link href="/pricing" className={accentOutlineButtonClass}>
                View pricing
              </Link>
            </div>
            <ul className="mt-6 grid gap-4 md:grid-cols-2">
              {pricingPreviewPlans.map((plan) => {
                const pricing = plan.pricing;
                const sampleStudents = 50;
                const sampleMonthly =
                  pricing?.baseAmount != null && pricing.perStudentAmount != null && pricing.maxStudents != null
                    ? calculateMonthlyPlanPrice({
                        baseAmount: pricing.baseAmount,
                        perStudentAmount: pricing.perStudentAmount,
                        activeStudents: sampleStudents,
                        maxStudents: pricing.maxStudents,
                      })
                    : null;
                return (
                  <li key={plan.id} className="rounded-2xl border border-line bg-paper-elevated px-5 py-4">
                    <p className="text-sm font-semibold text-ink">{plan.displayName ?? plan.name}</p>
                    {pricing && pricing.baseAmount != null && pricing.perStudentAmount != null && sampleMonthly != null ? (
                      <>
                        <p className="mt-1 text-xs font-medium text-ink">
                          {formatPublishedPlanFormula(pricing.baseAmount, pricing.perStudentAmount)}
                        </p>
                        <p className="mt-1 font-display text-2xl text-ink">
                          {formatPkr(sampleMonthly)}
                          <span className="text-sm font-normal text-muted"> / month</span>
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {formatCalculatorBreakdown(pricing.baseAmount, pricing.perStudentAmount, sampleStudents)}
                        </p>
                      </>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs text-muted" role="note">
              {pricingPage.notice}
            </p>
          </div>
        </section>
      ) : null}

      {showSection("faq") ? (
        <section aria-labelledby="faq-heading" className="border-t border-line/80 bg-paper-elevated/40">
          <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-10">
            <h2 id="faq-heading" className="font-display text-2xl tracking-tight text-ink">
              {homeContent.faq.heading}
            </h2>
            <dl className="mt-5 grid gap-4 md:grid-cols-2">
              {faqPreview.map((item) => (
                <div key={item.question} className="rounded-2xl border border-line bg-paper-elevated px-4 py-3">
                  <dt className="text-sm font-semibold text-ink">{item.question}</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-muted">{item.answer}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm">
              <Link href="/contact" className="font-semibold text-teal underline-offset-2 hover:underline">
                More questions? Contact us
              </Link>
              {" · "}
              <Link href={marketingCta.signIn.href} className="font-semibold text-ink underline-offset-2 hover:underline">
                School login
              </Link>
            </p>
          </div>
        </section>
      ) : null}
    </main>
  );
}
