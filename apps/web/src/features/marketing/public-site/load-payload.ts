import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { PublicSitePayload } from "@/features/platform/public-site/types";

function parsePayload(raw: unknown): PublicSitePayload | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  return raw as PublicSitePayload;
}

export async function loadPublicSitePayload(
  supabase: SupabaseClient,
  options?: { includeDrafts?: boolean },
): Promise<PublicSitePayload | null> {
  const { data, error } = await supabase.rpc("get_public_site_payload", {
    p_include_drafts: options?.includeDrafts ?? false,
  });

  if (error) {
    throw new Error(error.message || "Could not load public site content.");
  }

  return parsePayload(data);
}

export function isSectionEnabled(
  payload: PublicSitePayload,
  sectionKey: string,
): boolean {
  const section = payload.sections.find((s) => s.key === sectionKey);
  return section?.isEnabled ?? false;
}
