type Step = {
  step: string;
  title: string;
  body: string;
};

type MarketingStepCardsProps = {
  steps: readonly Step[];
};

export function MarketingStepCards({ steps }: MarketingStepCardsProps) {
  return (
    <section
      aria-label="How it works"
      className="border-b border-line/80 bg-paper"
    >
      <div className="mx-auto grid w-full max-w-6xl gap-4 px-6 py-8 sm:grid-cols-3 sm:px-10 sm:py-10">
        {steps.map((item) => (
          <article
            key={item.step}
            className="rounded-2xl border border-line/90 bg-paper-elevated px-5 py-5 shadow-[0_16px_40px_-36px_rgba(11,31,51,0.35)]"
          >
            <p className="text-[0.65rem] font-bold tracking-[0.2em] text-accent uppercase">
              {item.step}
            </p>
            <h2 className="mt-2 font-display text-lg font-semibold text-ink">
              {item.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {item.body}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
