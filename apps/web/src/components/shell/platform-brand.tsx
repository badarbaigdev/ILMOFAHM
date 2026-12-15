import Link from "next/link";

import { brand } from "@/lib/brand";

export function PlatformLogo({
  size = "md",
  className = "",
}: {
  size?: "sm" | "md";
  className?: string;
}) {
  const dim = size === "sm" ? "h-8 w-8 text-xs" : "h-9 w-9 text-sm";
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-teal to-[#0f5c56] font-display font-bold text-white shadow-sm ${dim} ${className}`}
    >
      IL
    </span>
  );
}

/** ILMOFAHM lockup when the platform console is the primary workspace. */
export function ConsolePlatformBrand({
  href,
  className = "",
  subtitle,
}: {
  href: string;
  className?: string;
  subtitle?: string;
}) {
  return (
    <Link
      href={href}
      className={`group flex items-start gap-2.5 no-underline ${className}`}
      aria-label={`${brand.productName} home`}
    >
      <PlatformLogo className="mt-0.5" />
      <div className="min-w-0">
        <p className="text-[0.6rem] font-semibold tracking-[0.16em] text-teal-bright/90 uppercase">
          {brand.institutionalLabel}
        </p>
        <p className="text-base font-semibold tracking-tight text-teal-bright transition-colors group-hover:text-white">
          {brand.productName}
        </p>
        <p className="mt-1 text-[0.7rem] leading-snug text-white/55">
          {brand.tagline}
        </p>
        {subtitle ? (
          <p className="mt-2 text-[0.65rem] font-medium tracking-wide text-white/45 uppercase">
            {subtitle}
          </p>
        ) : null}
      </div>
    </Link>
  );
}

/** Platform credit anchored to the bottom of the dark navigation sidebar. */
export function ConsolePlatformBrandSidebarFooter() {
  return (
    <div
      className="flex items-center gap-2.5 border-t border-white/10 px-5 py-3"
      role="img"
      aria-label={`${brand.productName} — ${brand.tagline}`}
    >
      <PlatformLogo size="sm" className="opacity-95" />
      <div className="min-w-0">
        <p className="truncate text-[0.65rem] font-semibold text-white/70">
          {brand.productName}
        </p>
        <p className="truncate text-[0.6rem] leading-snug text-white/40">
          {brand.tagline}
        </p>
      </div>
    </div>
  );
}
