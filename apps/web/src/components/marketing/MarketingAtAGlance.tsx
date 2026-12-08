import Link from "next/link";

import { homeContent } from "@/features/marketing/content";

export function MarketingAtAGlance() {
  return (
    <section
      aria-labelledby="at-a-glance-heading"
      className="border-t border-line/80 bg-paper-elevated/50"
    >
      <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-10 sm:py-12">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <h2
              id="at-a-glance-heading"
              className="font-display text-2xl tracking-tight text-ink sm:text-3xl"
            >
              {homeContent.glimpse.heading}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
              {homeContent.glimpse.lead}
            </p>
          </div>
          <p className="text-sm">
            <Link
              href="/features"
              className="font-semibold text-teal underline-offset-2 hover:underline"
            >
              Full feature list
            </Link>
          </p>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {homeContent.glimpse.pillars.map((pillar) => (
            <li
              key={pillar.title}
              className="rounded-2xl border border-line/90 bg-paper-elevated px-4 py-4 shadow-[0_12px_40px_-32px_rgba(11,31,51,0.35)]"
            >
              <span
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal/10 text-lg"
                aria-hidden
              >
                {pillar.icon}
              </span>
              <h3 className="mt-3 text-sm font-semibold text-ink">
                {pillar.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
                {pillar.body}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
