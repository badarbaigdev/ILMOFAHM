import Link from "next/link";

import {
  accentButtonClass,
  accentOutlineButtonClass,
} from "@/components/marketing/form-styles";
import {
  capacityPricingTiers,
  pricingPage,
} from "@/features/marketing/pricing";

export function MarketingPricingGrid() {
  return (
    <>
      <ul className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {capacityPricingTiers.map((tier) => (
          <li
            key={tier.id}
            className={[
              "flex flex-col rounded-3xl border px-5 py-6",
              tier.emphasized
                ? "border-ink bg-ink text-paper-elevated shadow-lg"
                : "border-line bg-paper-elevated",
            ].join(" ")}
          >
            {tier.emphasized ? (
              <p className="mb-2 inline-flex w-fit rounded-full bg-accent px-2.5 py-0.5 text-[0.65rem] font-bold tracking-wide text-white uppercase">
                Most popular
              </p>
            ) : null}
            <p
              className={[
                "text-sm font-medium",
                tier.emphasized ? "text-white/80" : "text-muted",
              ].join(" ")}
            >
              {tier.studentLabel}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold">
              {tier.amountLabel}
            </p>
            <p
              className={[
                "mt-2 flex-1 text-sm",
                tier.emphasized ? "text-white/75" : "text-muted",
              ].join(" ")}
            >
              {tier.summary}
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              {tier.highlights.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-accent" aria-hidden>
                    ✓
                  </span>
                  <span
                    className={
                      tier.emphasized ? "text-white/90" : "text-ink-soft"
                    }
                  >
                    {item}
                  </span>
                </li>
              ))}
            </ul>
            <Link
              href="/demo"
              className={[
                "mt-6 text-center",
                tier.emphasized ? accentButtonClass : accentOutlineButtonClass,
              ].join(" ")}
            >
              Request a demo
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <section className="rounded-3xl border border-line bg-paper-elevated p-6">
          <h2 className="font-display text-xl text-ink">
            More than 3,000 students?
          </h2>
          <p className="mt-2 text-sm text-muted">
            Multi-campus networks and custom quotes — we will size capacity and
            support with you.
          </p>
          <Link
            href="/contact"
            className={[accentButtonClass, "mt-4 inline-flex"].join(" ")}
          >
            Request a custom quote
          </Link>
        </section>
        <section className="rounded-3xl bg-ink p-6 text-paper-elevated">
          <h2 className="font-display text-xl">What you are paying for</h2>
          <p className="mt-2 text-sm text-white/78">
            All school modules in the catalog for your band — not à-la-carte
            surprises. {pricingPage.notice}
          </p>
        </section>
      </div>
    </>
  );
}
