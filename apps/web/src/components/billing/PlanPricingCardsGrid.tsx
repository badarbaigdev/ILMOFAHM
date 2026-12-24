"use client";

import Link from "next/link";
import { accentButtonClass, accentOutlineButtonClass } from "@/components/marketing/form-styles";
import { formatPkr, formatPublishedPlanFormula } from "@/features/billing/plan-pricing";
import type { PublicMarketingPlanCard } from "@/features/marketing/load-public-pricing";
import { pricingPage } from "@/features/marketing/pricing";

export type PlanPricingCardsGridProps = {
  plans: PublicMarketingPlanCard[];
  currentPlanId?: string;
  variant?: "marketing" | "school";
};

function HangingPriceTag({ baseAmount, emphasized }: { baseAmount: number; emphasized?: boolean }) {
  return (
    <div className="relative flex justify-center pt-2">
      <div
        className={[
          "relative rotate-[-2deg] rounded-lg px-5 py-3 shadow-lg",
          emphasized ? "bg-accent text-white" : "bg-ink text-paper-elevated",
        ].join(" ")}
      >
        <span
          className="absolute -top-2.5 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-paper-elevated bg-line shadow-sm"
          aria-hidden
        />
        <p className="font-display text-3xl font-semibold tracking-tight">{formatPkr(baseAmount)}</p>
        <p
          className={[
            "text-center text-[0.65rem] font-semibold uppercase tracking-wide",
            emphasized ? "text-white/90" : "text-paper-elevated/80",
          ].join(" ")}
        >
          / month base
        </p>
      </div>
    </div>
  );
}

function PlanCardFooter({
  plan,
  isCurrent,
  schoolMode,
  emphasized,
}: {
  plan: PublicMarketingPlanCard;
  isCurrent: boolean;
  schoolMode: boolean;
  emphasized?: boolean;
}) {
  if (schoolMode) {
    if (isCurrent) {
      return (
        <p
          className={[
            "mt-6 rounded-xl border px-3 py-2.5 text-center text-sm font-semibold",
            emphasized ? "border-white/25 bg-white/10 text-white" : "border-teal/30 bg-teal/5 text-teal-900",
          ].join(" ")}
        >
          Your current plan
        </p>
      );
    }
    return (
      <a href="#billing-request-upgrade" className={[accentOutlineButtonClass, "mt-6 block text-center"].join(" ")}>
        Request upgrade
      </a>
    );
  }

  return (
    <Link href={plan.cta.href} className={["mt-6 text-center", emphasized ? accentButtonClass : accentOutlineButtonClass].join(" ")}>
      {plan.cta.label}
    </Link>
  );
}

function FormulaPlanCard({ plan, isCurrent, schoolMode }: { plan: PublicMarketingPlanCard; isCurrent: boolean; schoolMode: boolean }) {
  const pricing = plan.pricing;

  if (!pricing || pricing.baseAmount == null || pricing.perStudentAmount == null || pricing.maxStudents == null) {
    return null;
  }

  const emphasized = plan.emphasized;
  const capacityLabel = plan.studentCapacityLabel;
  const showMostPopular = emphasized && !isCurrent;
  const displayName = plan.displayName ?? plan.name;
  const tierLabel = plan.tierLabel ?? plan.name;
  const namesDiffer = Boolean(displayName && tierLabel && displayName !== tierLabel);
  const cardTitle = namesDiffer ? displayName : `${plan.tierOrder}. ${tierLabel}`;

  return (
    <li
      className={[
        "relative flex flex-col overflow-visible rounded-3xl border px-5 pb-6 pt-4",
        isCurrent && !emphasized ? "border-teal ring-2 ring-teal/30" : "",
        emphasized ? "border-ink bg-ink text-paper-elevated shadow-xl ring-1 ring-ink/10 lg:-translate-y-1" : "border-line bg-paper-elevated",
        isCurrent && emphasized ? "ring-2 ring-teal/40" : "",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          {namesDiffer ? (
            <p className={["text-xs font-bold tracking-widest uppercase", emphasized ? "text-white/60" : "text-muted"].join(" ")}>
              {plan.tierOrder}. {tierLabel}
            </p>
          ) : null}
          {isCurrent ? (
            <span className="mt-2 inline-flex rounded-full bg-teal px-2.5 py-0.5 text-[0.6rem] font-bold tracking-wide text-white uppercase">
              Your plan
            </span>
          ) : null}
        </div>
        {showMostPopular ? (
          <span className="shrink-0 rounded-full bg-accent px-2.5 py-0.5 text-[0.6rem] font-bold tracking-wide text-white uppercase">
            Most popular
          </span>
        ) : null}
      </div>

      <h3 className={["mt-2 font-display text-xl", emphasized ? "text-white" : "text-ink"].join(" ")}>{cardTitle}</h3>
      <p className={["mt-1 text-sm", emphasized ? "text-white/75" : "text-muted"].join(" ")}>{plan.summary}</p>

      <HangingPriceTag baseAmount={pricing.baseAmount} emphasized={emphasized} />

      <p className={["mt-4 text-center text-sm font-medium", emphasized ? "text-white/90" : "text-ink"].join(" ")}>
        {formatPublishedPlanFormula(pricing.baseAmount, pricing.perStudentAmount)}
      </p>
      {capacityLabel ? (
        <p className={["mt-1 text-center text-xs font-semibold", emphasized ? "text-white/70" : "text-muted"].join(" ")}>{capacityLabel}</p>
      ) : null}

      <ul className="mt-5 flex-1 space-y-2 text-sm">
        {plan.highlights.map((item) => (
          <li key={item} className="flex gap-2">
            <span className="text-teal" aria-hidden>
              ✓
            </span>
            <span className={emphasized ? "text-white/90" : "text-ink-soft"}>{item}</span>
          </li>
        ))}
      </ul>

      <PlanCardFooter plan={plan} isCurrent={isCurrent} schoolMode={schoolMode} emphasized={emphasized} />
    </li>
  );
}

function EnterprisePlanCard({ plan, isCurrent, schoolMode }: { plan: PublicMarketingPlanCard; isCurrent: boolean; schoolMode: boolean }) {
  return (
    <li
      className={[
        "relative flex flex-col rounded-3xl border-2 border-teal/30 bg-gradient-to-br from-paper-elevated via-paper to-teal/5 px-6 py-7 sm:col-span-2 xl:col-span-1",
        isCurrent ? "ring-2 ring-teal/35" : "",
      ].join(" ")}
    >
      <p className="text-xs font-bold tracking-[0.25em] text-teal uppercase">
        {plan.enterpriseSectionLabel ?? "Enterprise"} · {plan.tierOrder}. {plan.tierLabel}
      </p>
      {isCurrent ? (
        <span className="mt-2 inline-flex w-fit rounded-full bg-teal px-2.5 py-0.5 text-[0.6rem] font-bold tracking-wide text-white uppercase">
          Your plan
        </span>
      ) : null}
      <h3 className="mt-3 font-display text-2xl text-ink">{plan.name}</h3>

      <div className="mt-5 rounded-2xl border border-dashed border-teal/40 bg-paper-elevated/90 px-4 py-8 text-center">
        <p className="font-display text-2xl text-ink">Negotiated pricing</p>
        <p className="mt-2 text-sm text-muted">Multiple campuses · all available features</p>
      </div>

      <ul className="mt-6 grid flex-1 gap-2 text-sm sm:grid-cols-2">
        {plan.highlights.map((item) => (
          <li key={item} className="flex gap-2">
            <span className="text-teal" aria-hidden>
              ✓
            </span>
            <span className="text-ink-soft">{item}</span>
          </li>
        ))}
      </ul>

      {schoolMode ? (
        isCurrent ? (
          <p className="mt-8 rounded-xl border border-teal/30 bg-teal/5 px-3 py-2.5 text-center text-sm font-semibold text-teal-900">
            Your current plan
          </p>
        ) : (
          <a href="#billing-request-upgrade" className={[accentOutlineButtonClass, "mt-8 block text-center"].join(" ")}>
            Contact for Custom
          </a>
        )
      ) : (
        <Link href={plan.cta.href} className={[accentOutlineButtonClass, "mt-8 block text-center"].join(" ")}>
          {plan.cta.label}
        </Link>
      )}
    </li>
  );
}

export function PlanPricingCardsGrid({ plans, currentPlanId, variant = "marketing" }: PlanPricingCardsGridProps) {
  const schoolMode = variant === "school";
  const formulaPlans = plans.filter((p) => !p.isEnterpriseQuote);
  const enterprise = plans.find((p) => p.isEnterpriseQuote);

  return (
    <>
      {variant === "marketing" ? (
        <div className="mb-8 flex flex-col items-center text-center">
          <p className="inline-flex rounded-full bg-accent/15 px-4 py-1.5 text-xs font-bold tracking-[0.2em] text-accent uppercase">
            15-day free trial
          </p>
          <h2 className="mt-4 font-display text-2xl tracking-tight text-ink sm:text-3xl">{pricingPage.subheading}</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">{pricingPage.sublead}</p>
        </div>
      ) : (
        <div className="mb-6">
          <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">Available plans</h2>
          <p className="mt-1 text-sm text-muted">Published PKR tiers and entitlements. Use Request upgrade below to change your school plan.</p>
        </div>
      )}

      <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {formulaPlans.map((plan) => (
          <FormulaPlanCard key={plan.id} plan={plan} isCurrent={Boolean(currentPlanId && plan.id === currentPlanId)} schoolMode={schoolMode} />
        ))}
        {enterprise ? (
          <EnterprisePlanCard plan={enterprise} isCurrent={Boolean(currentPlanId && enterprise.id === currentPlanId)} schoolMode={schoolMode} />
        ) : null}
      </ul>

      {variant === "marketing" ? (
        <div className="mt-8 rounded-2xl border border-line bg-paper-elevated/80 px-5 py-4 text-sm text-muted">
          <p>{pricingPage.trialNote}</p>
          <p className="mt-2">{pricingPage.notice}</p>
        </div>
      ) : null}
    </>
  );
}
