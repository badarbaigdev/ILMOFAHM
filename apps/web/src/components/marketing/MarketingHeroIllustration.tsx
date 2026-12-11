type MarketingHeroIllustrationProps = {
  className?: string;
  tone?: "light" | "dark";
};

/**
 * Lightweight SVG “clipart” for the marketing hero — no external assets.
 */
export function MarketingHeroIllustration({
  className = "",
  tone = "light",
}: MarketingHeroIllustrationProps) {
  const glowClass =
    tone === "dark"
      ? "from-teal-bright/25 via-white/5 to-accent/10"
      : "from-teal/20 via-teal-bright/10 to-ink/5";

  return (
    <div
      className={[
        "relative mx-auto w-full max-w-md lg:max-w-none",
        className,
      ].join(" ")}
      aria-hidden
    >
      <div
        className={[
          "absolute -inset-4 rounded-[2rem] bg-gradient-to-br blur-2xl",
          glowClass,
        ].join(" ")}
      />
      <svg
        viewBox="0 0 480 400"
        className="relative w-full drop-shadow-[0_24px_48px_rgba(11,31,51,0.12)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          x="40"
          y="48"
          width="400"
          height="300"
          rx="24"
          className="fill-paper-elevated stroke-line"
          strokeWidth="2"
        />
        <path d="M40 108h400" className="stroke-line" strokeWidth="2" />
        <circle cx="76" cy="78" r="8" className="fill-teal-bright/80" />
        <circle cx="104" cy="78" r="8" className="fill-amber-400/90" />
        <circle cx="132" cy="78" r="8" className="fill-teal/50" />
        <rect
          x="68"
          y="140"
          width="140"
          height="88"
          rx="12"
          className="fill-teal/10 stroke-teal/30"
          strokeWidth="1.5"
        />
        <rect
          x="228"
          y="140"
          width="184"
          height="40"
          rx="10"
          className="fill-ink/5"
        />
        <rect
          x="228"
          y="192"
          width="120"
          height="12"
          rx="6"
          className="fill-muted/25"
        />
        <rect
          x="228"
          y="212"
          width="160"
          height="12"
          rx="6"
          className="fill-muted/20"
        />
        <rect
          x="68"
          y="248"
          width="344"
          height="72"
          rx="14"
          className="fill-paper stroke-line"
          strokeWidth="1.5"
        />
        <path
          d="M96 284h72M96 300h104"
          className="stroke-teal/40"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <circle
          cx="368"
          cy="284"
          r="22"
          className="fill-teal/15 stroke-teal"
          strokeWidth="2"
        />
        <path
          d="M358 284l7 7 14-16"
          className="stroke-teal"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g transform="translate(320 48)">
          <rect
            x="0"
            y="0"
            width="88"
            height="112"
            rx="16"
            className="fill-teal stroke-teal-bright/40"
            strokeWidth="2"
          />
          <rect
            x="14"
            y="20"
            width="60"
            height="8"
            rx="4"
            className="fill-paper-elevated/90"
          />
          <rect
            x="14"
            y="36"
            width="44"
            height="8"
            rx="4"
            className="fill-paper-elevated/70"
          />
          <rect
            x="14"
            y="56"
            width="60"
            height="36"
            rx="8"
            className="fill-paper-elevated/25"
          />
        </g>
        <ellipse cx="120" cy="336" rx="56" ry="10" className="fill-ink/8" />
        <g transform="translate(28 300)">
          <circle
            cx="32"
            cy="32"
            r="28"
            className="fill-amber-100 stroke-amber-300"
            strokeWidth="2"
          />
          <circle cx="32" cy="26" r="10" className="fill-amber-200" />
          <path
            d="M14 48c4-10 12-14 18-14s14 4 18 14"
            className="fill-amber-200"
          />
        </g>
      </svg>
    </div>
  );
}
