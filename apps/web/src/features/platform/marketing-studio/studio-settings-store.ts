import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  defaultBusinessCardConfig,
  defaultEmailStudioConfig,
  defaultHandoutPrintConfig,
  defaultStudioDocumentOptions,
} from "@/features/platform/marketing-studio/studio-defaults";
import { normalizeStudioRenderContext } from "@/features/platform/marketing-studio/studio-render-context";
import type {
  BusinessCardConfig,
  EmailStudioConfig,
  HandoutPrintConfig,
  StudioDocumentOptions,
  StudioRenderContext,
} from "@/features/platform/marketing-studio/studio-types";

export type MarketingStudioSettingsSnapshot = {
  document: StudioDocumentOptions;
  email: EmailStudioConfig;
  handout: HandoutPrintConfig;
  businessCard: BusinessCardConfig;
};

type SettingsRow = {
  document_contact: unknown;
  document_typography: unknown;
  email_config: unknown;
  handout_config: unknown;
  business_card_config: unknown;
};

function mergeDocumentOptions(
  contact: unknown,
  typography: unknown,
): StudioDocumentOptions {
  const base = defaultStudioDocumentOptions();
  const contactObj =
    contact && typeof contact === "object"
      ? (contact as Partial<StudioDocumentOptions["contact"]>)
      : {};
  const typographyObj =
    typography && typeof typography === "object"
      ? (typography as Partial<StudioDocumentOptions["typography"]>)
      : {};
  return {
    contact: { ...base.contact, ...contactObj },
    typography: { ...base.typography, ...typographyObj },
  };
}

function mergeEmailConfig(raw: unknown): EmailStudioConfig {
  const base = defaultEmailStudioConfig();
  if (!raw || typeof raw !== "object") {
    return base;
  }
  const partial = raw as Partial<EmailStudioConfig>;
  return {
    schoolLogoUrl:
      typeof partial.schoolLogoUrl === "string"
        ? partial.schoolLogoUrl
        : base.schoolLogoUrl,
    includes: {
      ...base.includes,
      ...(partial.includes && typeof partial.includes === "object"
        ? (partial.includes as EmailStudioConfig["includes"])
        : {}),
    },
  };
}

function mergeHandoutConfig(raw: unknown): HandoutPrintConfig {
  const base = defaultHandoutPrintConfig();
  if (!raw || typeof raw !== "object") {
    return base;
  }
  const partial = raw as Partial<HandoutPrintConfig>;
  return {
    sections: {
      ...base.sections,
      ...(partial.sections && typeof partial.sections === "object"
        ? partial.sections
        : {}),
    },
    bulletLines: Array.isArray(partial.bulletLines)
      ? partial.bulletLines.map((line) => String(line))
      : base.bulletLines,
    playbookCardIndices: Array.isArray(partial.playbookCardIndices)
      ? partial.playbookCardIndices
          .map((n) => Number(n))
          .filter((n) => Number.isInteger(n) && n >= 0)
      : base.playbookCardIndices,
  };
}

function mergeBusinessCardConfig(raw: unknown): BusinessCardConfig {
  const base = defaultBusinessCardConfig();
  if (!raw || typeof raw !== "object") {
    return base;
  }
  const partial = raw as Partial<BusinessCardConfig>;
  return {
    orientation:
      partial.orientation === "portrait" ? "portrait" : base.orientation,
    personName:
      typeof partial.personName === "string"
        ? partial.personName
        : base.personName,
    jobTitle:
      typeof partial.jobTitle === "string" ? partial.jobTitle : base.jobTitle,
    organization:
      typeof partial.organization === "string"
        ? partial.organization
        : base.organization,
    websiteUrl:
      typeof partial.websiteUrl === "string"
        ? partial.websiteUrl
        : base.websiteUrl,
    includes: {
      ...base.includes,
      ...(partial.includes && typeof partial.includes === "object"
        ? partial.includes
        : {}),
    },
  };
}

export function marketingStudioSettingsFromRow(
  row: SettingsRow | null | undefined,
): MarketingStudioSettingsSnapshot {
  if (!row) {
    return {
      document: defaultStudioDocumentOptions(),
      email: defaultEmailStudioConfig(),
      handout: defaultHandoutPrintConfig(),
      businessCard: defaultBusinessCardConfig(),
    };
  }
  return {
    document: mergeDocumentOptions(
      row.document_contact,
      row.document_typography,
    ),
    email: mergeEmailConfig(row.email_config),
    handout: mergeHandoutConfig(row.handout_config),
    businessCard: mergeBusinessCardConfig(row.business_card_config),
  };
}

export function toStudioRenderContext(
  snapshot: MarketingStudioSettingsSnapshot,
): StudioRenderContext {
  return normalizeStudioRenderContext({
    document: snapshot.document,
    email: snapshot.email,
  });
}

/** Saved design-studio settings used by all branded operator email previews. */
export async function loadMarketingStudioSettings(
  supabase: SupabaseClient,
): Promise<MarketingStudioSettingsSnapshot> {
  const { data, error } = await supabase
    .from("platform_marketing_studio_settings")
    .select(
      "document_contact, document_typography, email_config, handout_config, business_card_config",
    )
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    return marketingStudioSettingsFromRow(null);
  }
  return marketingStudioSettingsFromRow(data as SettingsRow);
}

export async function loadMarketingStudioRenderContext(
  supabase: SupabaseClient,
): Promise<StudioRenderContext> {
  const snapshot = await loadMarketingStudioSettings(supabase);
  return toStudioRenderContext(snapshot);
}
