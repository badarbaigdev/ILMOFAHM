import Link from "next/link";

import {
  accentButtonClass,
  heroGhostButtonClass,
  secondaryButtonClass,
  whatsappButtonClass,
} from "@/components/marketing/form-styles";
import { marketingCta } from "@/features/marketing/content";
import { getWhatsAppTrialHref } from "@/features/marketing/whatsapp-trial";

type MarketingPrimaryActionsProps = {
  layout?: "row" | "stack";
  className?: string;
  variant?: "default" | "onDark";
};

export function MarketingPrimaryActions({
  layout = "row",
  className = "",
  variant = "default",
}: MarketingPrimaryActionsProps) {
  const whatsappHref = getWhatsAppTrialHref();
  const flexClass =
    layout === "stack"
      ? "flex flex-col gap-2.5"
      : "flex flex-wrap gap-2.5 sm:gap-3";
  const onDark = variant === "onDark";

  return (
    <div className={[flexClass, className].join(" ")}>
      <Link
        href={onDark ? "/free-trial" : marketingCta.register.href}
        className={accentButtonClass}
      >
        {onDark ? "Request free trial" : marketingCta.register.label}
      </Link>
      <Link
        href={marketingCta.demo.href}
        className={onDark ? heroGhostButtonClass : secondaryButtonClass}
      >
        {onDark ? "Book a demo" : marketingCta.demo.label}
      </Link>
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className={whatsappButtonClass}
      >
        WhatsApp
      </a>
    </div>
  );
}
