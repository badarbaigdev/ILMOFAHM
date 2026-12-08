import type { Metadata } from "next";

import { DemoBookingPanel } from "@/components/marketing/DemoBookingPanel";
import { MarketingDarkHero } from "@/components/marketing/MarketingDarkHero";
import { MarketingFormCard } from "@/components/marketing/MarketingFormCard";
import { MarketingLeadSidebar } from "@/components/marketing/MarketingLeadSidebar";
import { demoPageContent } from "@/features/marketing/demo-content";
import { brand } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Book a demo",
  description: `Book a live walkthrough of ${brand.productName} for your school or academy.`,
};

const demoFacts = [
  {
    title: "Weekdays only",
    body: "Saturday and Sunday are closed.",
  },
  {
    title: "9:00–17:00 PKT",
    body: "One-hour slots. Taken hours stay locked once booking is live.",
  },
  {
    title: "Live office walkthrough",
    body: "Attendance, fees, and setup — not slides.",
  },
] as const;

export default function DemoPage() {
  return (
    <main id="main-content" tabIndex={-1} className="outline-none">
      <MarketingDarkHero
        title="Book a demo hour"
        lead="Pick a weekday and an open hour. The demo is a live office walkthrough — not a slide deck."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Book a demo" },
        ]}
        showActions={false}
        compact
      />

      <section className="border-b border-line/80 bg-paper py-6">
        <ul className="mx-auto grid w-full max-w-6xl gap-3 px-6 sm:grid-cols-3 sm:px-10">
          {demoFacts.map((item) => (
            <li
              key={item.title}
              className="rounded-2xl border border-line bg-paper-elevated px-4 py-3"
            >
              <p className="text-sm font-semibold text-ink">{item.title}</p>
              <p className="mt-1 text-xs text-muted">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-paper py-10 sm:py-12">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 sm:px-10 lg:grid-cols-[1.15fr_0.85fr]">
          <MarketingFormCard
            title="Book an hour"
            description={demoPageContent.lead}
            dark
          >
            <DemoBookingPanel />
          </MarketingFormCard>
          <MarketingLeadSidebar variant="demo" />
        </div>
      </section>
    </main>
  );
}