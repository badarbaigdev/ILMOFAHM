import type { ReactNode } from "react";

import {
  MarketingFormSurfaceProvider,
  type MarketingFormSurface,
} from "@/components/marketing/marketing-form-surface";

type MarketingFormCardProps = {
  title: string;
  description?: string;
  children: ReactNode;
  dark?: boolean;
};

export function MarketingFormCard({
  title,
  description,
  children,
  dark = false,
}: MarketingFormCardProps) {
  return (
    <div
      className={[
        "rounded-3xl border p-6 shadow-[0_24px_60px_-48px_rgba(11,31,51,0.45)] sm:p-8",
        dark
          ? "border-ink-soft/80 bg-ink text-paper-elevated"
          : "border-line/90 bg-paper-elevated",
      ].join(" ")}
    >
      {dark ? (
        <p className="text-[0.65rem] font-bold tracking-[0.2em] text-accent uppercase">
          Pakistan time
        </p>
      ) : null}
      <h2
        className={[
          "font-display text-2xl tracking-tight",
          dark ? "mt-1 text-white" : "text-ink",
        ].join(" ")}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={[
            "mt-2 text-sm leading-relaxed",
            dark ? "text-white/75" : "text-muted",
          ].join(" ")}
        >
          {description}
        </p>
      ) : null}
      <div className="mt-6">
        <MarketingFormSurfaceProvider value={dark ? "dark" : "light"}>
          {children}
        </MarketingFormSurfaceProvider>
      </div>
    </div>
  );
}

export type { MarketingFormSurface };
