import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getCatalogPlan, type PlanId } from "@/features/billing/plan-catalog";
import { normalizePlanPricingRow, type PlanPricingFormula } from "@/features/billing/plan-pricing";
import {
  ENTERPRISE_PRESENTATION,
  PRICING_TIER_PRESENTATION,
  PUBLIC_PRICING_PAGE_PLAN_IDS,
  isPublicFormulaPlanId,
} from "@/features/marketing/pricing-tier-presentation";

export type PublicMarketingPlanCard = {
  id: PlanId;
  name: string;
  summary: string;
  highlights: string[];
  cta: { href: string; label: string };
  emphasized: boolean;
  pricing: PlanPricingFormula | null;
  isEnterpriseQuote: boolean;
  tierOrder: string | null;
  tierLabel: string | null;
  displayName: string | null;
  studentCapacityLabel: string | null;
  enterpriseSectionLabel: string | null;
};

export async function loadPublicMarketingPricing(supabase: SupabaseClient): Promise<PublicMarketingPlanCard[]> {
  const { data, error } = await supabase
    .from("subscription_plans")
    .select(
      "id, name, summary, highlights, pricing_base_amount, pricing_per_student_amount, pricing_max_students, pricing_min_students, is_active, is_public",
    )
    .in("id", PUBLIC_PRICING_PAGE_PLAN_IDS)
    .eq("is_active", true)
    .eq("is_public", true);

  if (error) {
    throw new Error(error.message);
  }

  return buildPublicMarketingPlanCards(data ?? []);
}

export function buildPublicMarketingPlanCards(
  rows: Array<{
    id: string;
    name?: string;
    summary?: string;
    highlights?: unknown;
    pricing_base_amount?: number | string | null;
    pricing_per_student_amount?: number | string | null;
    pricing_max_students?: number | string | null;
    pricing_min_students?: number | string | null;
  }>,
): PublicMarketingPlanCard[] {
  const byId = new Map(rows.map((row) => [String(row.id), row]));

  return PUBLIC_PRICING_PAGE_PLAN_IDS.map((id) => {
    const catalog = getCatalogPlan(id);
    const row = byId.get(id);
    const highlights = row && Array.isArray(row.highlights) ? row.highlights.map((h) => String(h)) : catalog ? [...catalog.highlights] : [];

    const isEnterpriseQuote = id === "custom";
    const presentation = isPublicFormulaPlanId(id) ? PRICING_TIER_PRESENTATION[id] : null;

    return {
      id,
      name: row?.name ? String(row.name) : (catalog?.name ?? id),
      summary: row?.summary ? String(row.summary) : (catalog?.summary ?? ""),
      highlights,
      cta: catalog?.cta ?? { href: "/contact", label: "Contact" },
      emphasized: id === "premium",
      pricing: isEnterpriseQuote
        ? null
        : normalizePlanPricingRow(id, {
            pricing_base_amount: row?.pricing_base_amount,
            pricing_per_student_amount: row?.pricing_per_student_amount,
            pricing_max_students: row?.pricing_max_students,
            pricing_min_students: row?.pricing_min_students,
          }),
      isEnterpriseQuote,
      tierOrder: presentation?.order ?? (isEnterpriseQuote ? ENTERPRISE_PRESENTATION.order : null),
      tierLabel: presentation?.tierLabel ?? (isEnterpriseQuote ? ENTERPRISE_PRESENTATION.tierLabel : null),
      displayName: presentation?.displayName ?? null,
      studentCapacityLabel: presentation?.studentCapacityLabel ?? null,
      enterpriseSectionLabel: isEnterpriseQuote ? ENTERPRISE_PRESENTATION.sectionLabel : null,
    };
  });
}
