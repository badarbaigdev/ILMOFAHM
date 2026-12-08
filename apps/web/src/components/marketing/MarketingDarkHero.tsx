import type { ReactNode } from "react";

import {
  MarketingBreadcrumbs,
  type MarketingCrumb,
} from "@/components/marketing/MarketingBreadcrumbs";
import { MarketingHeroIllustration } from "@/components/marketing/MarketingHeroIllustration";
import { MarketingPrimaryActions } from "@/components/marketing/MarketingPrimaryActions";

type MarketingDarkHeroProps = {
  title: string;
  lead: string;
  breadcrumbs?: readonly MarketingCrumb[];
  eyebrow?: string;
  showIllustration?: boolean;
  showActions?: boolean;
  actions?: ReactNode;
  compact?: boolean;
};

export function MarketingDarkHero({
  title,
  lead,
  breadcrumbs,
  eyebrow,
  showIllustration = false,
  showActions = true,
  actions,
  compact = false,
}: MarketingDarkHeroProps) {
  const crumbs: readonly MarketingCrumb[] = breadcrumbs ?? [
    { label: "Home", href: "/" },
  ];

  return (
    <section className="relative overflow-hidden bg-ink text-paper-elevated">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_420px_at_0%_0%,rgba(20,184,166,0.18),transparent_55%),radial-gradient(600px_360px_at_100%_100%,rgba(196,130,90,0.12),transparent_50%)]"
      />
      <div
        className={[
          "relative mx-auto grid w-full max-w-6xl gap-8 px-6 sm:px-10",
          compact ? "py-10 lg:py-12" : "py-12 lg:py-16",
          showIllustration ? "lg:grid-cols-[1.1fr_0.9fr] lg:items-center" : "",
        ].join(" ")}
      >
        <div className="max-w-2xl">
          <MarketingBreadcrumbs items={crumbs} onDark />
          {eyebrow ? (
            <p className="mt-4 text-[0.65rem] font-semibold tracking-[0.24em] text-teal-bright uppercase">
              {eyebrow}
            </p>
          ) : null}
          <h1
            className={[
              "mt-3 font-display font-semibold leading-[1.05] tracking-tight text-white",
              compact
                ? "text-3xl sm:text-4xl"
                : "text-4xl sm:text-5xl lg:text-[3.25rem]",
            ].join(" ")}
          >
            {title}
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/78 sm:text-base">
            {lead}
          </p>
          {showActions ? (
            <div className="mt-7">
              {actions ?? <MarketingPrimaryActions variant="onDark" />}
            </div>
          ) : null}
        </div>
        {showIllustration ? (
          <MarketingHeroIllustration
            tone="dark"
            className="hidden lg:block lg:justify-self-end"
          />
        ) : null}
      </div>
    </section>
  );
}
