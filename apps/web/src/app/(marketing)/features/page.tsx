import type { Metadata } from "next";
import Link from "next/link";

import { MarketingDarkHero } from "@/components/marketing/MarketingDarkHero";
import { accentOutlineButtonClass } from "@/components/marketing/form-styles";
import { featuresContent } from "@/features/marketing/content";

export const metadata: Metadata = {
  title: "Features",
  description:
    "School administration, academics, attendance, fees, reporting, and multi-school SaaS architecture planned for ILMOFAHM.",
};

export default function FeaturesPage() {
  return (
    <main id="main-content" tabIndex={-1} className="outline-none">
      <MarketingDarkHero
        title={featuresContent.heading}
        lead={featuresContent.lead}
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Features" }]}
        showActions={false}
        compact
      />

      <section className="bg-paper py-10 sm:py-12">
        <div className="mx-auto w-full max-w-6xl px-6 sm:px-10">
          <ul className="grid gap-4 sm:grid-cols-2">
            {featuresContent.groups.map((group) => (
              <li
                key={group.title}
                className="rounded-3xl border border-line bg-paper-elevated p-5"
              >
                <h2 className="font-display text-xl tracking-tight text-ink">
                  {group.title}
                </h2>
                <ul className="mt-4 space-y-3">
                  {group.items.map((item) => (
                    <li key={item.title} className="flex gap-3 text-sm">
                      <span
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent"
                        aria-hidden
                      />
                      <p>
                        <span className="font-medium text-ink">
                          {item.title}
                        </span>
                        <span className="mx-2 text-muted">·</span>
                        <span className="text-xs font-semibold tracking-wide text-teal uppercase">
                          {
                            featuresContent.availabilityLabels[
                              item.availability
                            ]
                          }
                        </span>
                        <span className="mt-1 block text-muted">
                          {item.body}
                        </span>
                      </p>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>

          <p className="mt-8 text-center text-sm text-muted">
            <Link href="/free-trial" className={accentOutlineButtonClass}>
              Request free trial
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
