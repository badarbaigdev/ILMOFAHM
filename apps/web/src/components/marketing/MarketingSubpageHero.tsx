import { MarketingHeroIllustration } from "@/components/marketing/MarketingHeroIllustration";
import { MarketingPrimaryActions } from "@/components/marketing/MarketingPrimaryActions";

type MarketingSubpageHeroProps = {
  eyebrow?: string;
  heading: string;
  lead: string;
  notice?: string;
  showActions?: boolean;
};

export function MarketingSubpageHero({
  eyebrow,
  heading,
  lead,
  notice,
  showActions = true,
}: MarketingSubpageHeroProps) {
  return (
    <header className="relative overflow-hidden rounded-3xl border border-line/80 bg-paper-elevated/80 px-6 py-8 shadow-[0_20px_60px_-48px_rgba(11,31,51,0.45)] sm:px-10 sm:py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(520px_280px_at_100%_0%,rgba(20,184,166,0.12),transparent_60%)]"
      />
      <div className="relative grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div className="max-w-xl">
          {eyebrow ? (
            <p className="mb-2 text-xs font-semibold tracking-[0.2em] text-teal uppercase">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="font-display text-3xl tracking-tight text-ink sm:text-4xl">
            {heading}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            {lead}
          </p>
          {notice ? (
            <p
              className="mt-4 rounded-xl border border-line bg-paper/80 px-3 py-2.5 text-xs text-ink-soft sm:text-sm"
              role="note"
            >
              {notice}
            </p>
          ) : null}
          {showActions ? (
            <div className="mt-6">
              <MarketingPrimaryActions />
            </div>
          ) : null}
        </div>
        <MarketingHeroIllustration className="hidden max-h-[220px] lg:block" />
      </div>
    </header>
  );
}
