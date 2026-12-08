import Link from "next/link";

import {
  accentOutlineButtonClass,
  whatsappButtonClass,
} from "@/components/marketing/form-styles";
import { contactPageContent } from "@/features/marketing/contact-content";
import { marketingCta } from "@/features/marketing/content";
import { getWhatsAppTrialHref } from "@/features/marketing/whatsapp-trial";

type MarketingLeadSidebarProps = {
  variant?: "trial" | "contact" | "demo";
};

export function MarketingLeadSidebar({
  variant = "contact",
}: MarketingLeadSidebarProps) {
  const whatsappHref = getWhatsAppTrialHref();
  const phoneLine =
    contactPageContent.office.lines.find((line) => line.startsWith("+")) ??
    "+92 21 0000 0000";
  const emailLine =
    contactPageContent.office.lines.find((line) => line.includes("@")) ??
    "hello@ilmofahm.example.test";

  return (
    <aside className="flex flex-col gap-4">
      {variant === "trial" ? (
        <section className="rounded-2xl border border-line bg-paper-elevated p-5">
          <p className="text-[0.65rem] font-bold tracking-[0.18em] text-accent uppercase">
            Before you start
          </p>
          <h2 className="mt-2 font-display text-lg text-ink">
            Why a demo comes first
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            ILMOFAHM is a full school office product — not a toy account. A
            short live walkthrough helps your team see attendance, fees, and
            setup before we open a trial school.
          </p>
          <Link
            href="/pricing"
            className={[accentOutlineButtonClass, "mt-4 w-full"].join(" ")}
          >
            See illustrative PKR plans
          </Link>
        </section>
      ) : null}

      {variant === "demo" ? (
        <section className="rounded-2xl border border-line bg-paper-elevated p-5">
          <h2 className="font-display text-lg text-ink">No slot that works?</h2>
          <p className="mt-2 text-sm text-muted">
            Send a message instead — we will reply by email once delivery is
            connected.
          </p>
          <Link
            href="/contact"
            className={[accentOutlineButtonClass, "mt-4 w-full"].join(" ")}
          >
            Contact us
          </Link>
        </section>
      ) : null}

      <section className="rounded-2xl bg-ink p-5 text-paper-elevated">
        <h2 className="font-display text-lg">Prefer a quick chat?</h2>
        <p className="mt-2 text-sm text-white/75">{phoneLine}</p>
        <p className="mt-1 text-sm text-white/75">{emailLine}</p>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className={[whatsappButtonClass, "mt-4 w-full"].join(" ")}
        >
          {marketingCta.whatsapp.label}
        </a>
      </section>

      <section className="rounded-2xl border border-line bg-paper-elevated p-5 text-sm text-muted">
        <p>
          Already on ILMOFAHM?{" "}
          <Link
            href={marketingCta.signIn.href}
            className="font-semibold text-ink underline-offset-2 hover:underline"
          >
            School login
          </Link>
        </p>
      </section>
    </aside>
  );
}
