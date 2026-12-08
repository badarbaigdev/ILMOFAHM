"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { marketingCta } from "@/features/marketing/content";
import { getWhatsAppTrialHref } from "@/features/marketing/whatsapp-trial";

const SHOW_ON = new Set([
  "/",
  "/features",
  "/pricing",
  "/free-trial",
  "/demo",
  "/register-school",
  "/contact",
]);

export function MarketingMobileCtaBar() {
  const pathname = usePathname();
  if (!SHOW_ON.has(pathname)) {
    return null;
  }

  const whatsappHref = getWhatsAppTrialHref();

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 border-t border-line/80 bg-paper-elevated/95 p-3 backdrop-blur-md lg:hidden"
      role="presentation"
    >
      <SafeAreaPad className="pointer-events-auto mx-auto grid max-w-lg grid-cols-3 gap-2">
        <Link
          href="/free-trial"
          className="rounded-lg bg-accent px-2 py-2.5 text-center text-xs font-semibold text-white"
        >
          Trial
        </Link>
        <Link
          href={marketingCta.demo.href}
          className="rounded-lg border border-line bg-paper-elevated px-2 py-2.5 text-center text-xs font-semibold text-ink"
        >
          Demo
        </Link>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg bg-[#128C7E] px-2 py-2.5 text-center text-xs font-semibold text-white"
        >
          WhatsApp
        </a>
      </SafeAreaPad>
    </div>
  );
}

function SafeAreaPad({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={className}
      style={{ paddingBottom: "max(0px, env(safe-area-inset-bottom))" }}
    >
      {children}
    </div>
  );
}
