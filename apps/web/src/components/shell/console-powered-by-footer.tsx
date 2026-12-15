import { brand } from "@/lib/brand";
import { PlatformLogo } from "@/components/shell/platform-brand";

/** Sticky footer strip inside the console main column. */
export function ConsolePoweredByFooter() {
  return (
    <footer
      className="flex shrink-0 items-center justify-center gap-2 border-t border-line/80 bg-paper-elevated px-3 py-2 text-center text-xs text-muted sm:px-4 lg:px-5"
      aria-label="Platform attribution"
    >
      <PlatformLogo size="sm" className="!h-6 !w-6 !text-[0.55rem]" />
      <span>
        Powered by{" "}
        <span className="font-semibold text-ink">{brand.productName}</span>
        <span className="hidden sm:inline"> — {brand.tagline}</span>
      </span>
    </footer>
  );
}
