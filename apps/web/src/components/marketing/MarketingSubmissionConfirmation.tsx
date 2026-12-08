type MarketingSubmissionConfirmationProps = {
  heading?: string;
  body?: string;
};

export function MarketingSubmissionConfirmation({
  heading = "Thank you",
  body = "We have received your details. A member of our team will contact you shortly.",
}: MarketingSubmissionConfirmationProps) {
  return (
    <div className="rounded-3xl border border-line/90 bg-paper-elevated px-6 py-12 text-center shadow-[0_20px_50px_-40px_rgba(11,31,51,0.25)] sm:px-10">
      <span
        aria-hidden
        className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-teal/10 text-3xl text-teal"
      >
        ✓
      </span>
      <h2 className="mt-6 font-display text-2xl tracking-tight text-ink">
        {heading}
      </h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
        {body}
      </p>
    </div>
  );
}
