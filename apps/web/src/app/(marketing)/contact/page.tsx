import type { Metadata } from "next";
import Link from "next/link";

import { ContactForm } from "@/components/marketing/ContactForm";
import { MarketingDarkHero } from "@/components/marketing/MarketingDarkHero";
import { MarketingFormCard } from "@/components/marketing/MarketingFormCard";
import { MarketingLeadSidebar } from "@/components/marketing/MarketingLeadSidebar";
import { accentButtonClass } from "@/components/marketing/form-styles";
import { contactPageContent } from "@/features/marketing/contact-content";
import { getWhatsAppTrialHref } from "@/features/marketing/whatsapp-trial";
import { brand } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Contact",
  description: `Contact the ${brand.productName} team about partnerships, support, or school onboarding.`,
};

export default function ContactPage() {
  const whatsappHref = getWhatsAppTrialHref();

  return (
    <main id="main-content" tabIndex={-1} className="outline-none">
      <MarketingDarkHero
        title="Tell us about the school"
        lead={contactPageContent.lead}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Contact" },
        ]}
        compact
        actions={
          <div className="flex flex-wrap gap-3">
            <Link href="/demo" className={accentButtonClass}>
              Book a calendar
            </Link>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-xl border border-white/35 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              WhatsApp
            </a>
          </div>
        }
      />

      <section className="bg-paper py-10 sm:py-12">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 sm:px-10 lg:grid-cols-[0.85fr_1.15fr]">
          <aside className="flex flex-col gap-4">
            <MarketingLeadSidebar variant="contact" />
            <section className="rounded-2xl border border-line bg-paper-elevated p-5">
              <h2 className="font-display text-lg text-ink">Demo calendar</h2>
              <p className="mt-2 text-sm text-muted">
                {contactPageContent.channels[1]?.body}
              </p>
              <Link
                href="/demo"
                className={[accentButtonClass, "mt-4 inline-flex w-full justify-center"].join(
                  " ",
                )}
              >
                Book a calendar
              </Link>
            </section>
          </aside>
          <MarketingFormCard title="Send a message">
            <ContactForm panel />
          </MarketingFormCard>
        </div>
      </section>
    </main>
  );
}