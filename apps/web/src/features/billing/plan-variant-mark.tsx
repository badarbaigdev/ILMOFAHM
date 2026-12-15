import {
  type PlanId,
  type SchoolPlanVariant,
} from "@/features/billing/plan-catalog";

export type { SchoolPlanVariant } from "@/features/billing/plan-catalog";

const PLAN_VISUAL: Record<
  PlanId,
  { badgeClass: string; iconClass: string; label: string }
> = {
  demo: {
    badgeClass: "border-slate-300 bg-slate-100 text-slate-800",
    iconClass: "text-slate-600",
    label: "Demo plan",
  },
  basic: {
    badgeClass: "border-teal/30 bg-teal/10 text-teal-900",
    iconClass: "text-teal",
    label: "Basic plan",
  },
  premium: {
    badgeClass: "border-amber-300/80 bg-amber-50 text-amber-950",
    iconClass: "text-amber-600",
    label: "Premium plan",
  },
  custom: {
    badgeClass: "border-violet-300/80 bg-violet-50 text-violet-950",
    iconClass: "text-violet-600",
    label: "Custom plan",
  },
};

export function PlanVariantIcon({
  planId,
  className = "h-5 w-5",
}: {
  planId: PlanId;
  className?: string;
}) {
  const tone = PLAN_VISUAL[planId].iconClass;
  const cls = `${className} shrink-0 ${tone}`;

  switch (planId) {
    case "demo":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M9 3h6l1 4H8l1-4Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M8 7h8v11a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V7Z"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path
            d="M10 11h4M10 14h4"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      );
    case "basic":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" aria-hidden>
          <rect
            x="4"
            y="5"
            width="16"
            height="5"
            rx="1"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <rect
            x="4"
            y="12"
            width="16"
            height="7"
            rx="1"
            stroke="currentColor"
            strokeWidth="1.75"
          />
        </svg>
      );
    case "premium":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M12 3.5 14.8 9l6.2.9-4.5 4.4 1.1 6.2L12 17.8 6.4 20.5l1.1-6.2L3 9.9 9.2 9 12 3.5Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "custom":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" aria-hidden>
          <circle
            cx="6"
            cy="6"
            r="2.5"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <circle
            cx="18"
            cy="6"
            r="2.5"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <circle
            cx="12"
            cy="18"
            r="2.5"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path
            d="M8.2 7.6 10.5 15M15.8 7.6 13.5 15M7.8 6.8h8.4"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      );
    default:
      return null;
  }
}

export function SchoolPlanVariantBadge({ plan }: { plan: SchoolPlanVariant }) {
  const visual = PLAN_VISUAL[plan.planId];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.7rem] font-bold tracking-wide uppercase ${visual.badgeClass}`}
      title={plan.planName}
    >
      <PlanVariantIcon planId={plan.planId} className="h-3.5 w-3.5" />
      {plan.planName}
    </span>
  );
}

export function SchoolPlanVariantIconMark({
  plan,
}: {
  plan: SchoolPlanVariant;
}) {
  const visual = PLAN_VISUAL[plan.planId];
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center"
      title={visual.label}
    >
      <PlanVariantIcon planId={plan.planId} className="h-6 w-6" />
      <span className="sr-only">{visual.label}</span>
    </span>
  );
}
