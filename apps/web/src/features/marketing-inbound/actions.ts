"use server";

import { headers } from "next/headers";

import {
  buildMarketingLeadRateLimitKey,
  checkRateLimit,
} from "@/features/marketing-inbound/rate-limit";
import type {
  MarketingLeadKind,
  SubmitMarketingLeadState,
} from "@/features/marketing-inbound/types";
import { initialSubmitMarketingLeadState } from "@/features/marketing-inbound/types";
import { isEnvValidationError } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type { SubmitMarketingLeadState };

function clientIpFromHeaders(headerStore: Headers): string | null {
  const forwarded = headerStore.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headerStore.get("x-real-ip");
}

export type MarketingLeadInput = {
  kind: MarketingLeadKind;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  schoolName?: string;
  city?: string;
  subject?: string;
  message?: string;
  payload?: Record<string, unknown>;
  sourcePath: string;
  honeypot?: string;
};

export async function submitMarketingLead(
  input: MarketingLeadInput,
): Promise<SubmitMarketingLeadState> {
  const email = input.contactEmail.trim();
  if (!email) {
    return {
      ...initialSubmitMarketingLeadState,
      error: "Email is required.",
      fieldErrors: { contactEmail: "Email is required." },
    };
  }

  try {
    const headerStore = await headers();
    const rate = checkRateLimit(
      buildMarketingLeadRateLimitKey({
        ip: clientIpFromHeaders(headerStore),
        email,
        kind: input.kind,
      }),
    );
    if (!rate.allowed) {
      return {
        ...initialSubmitMarketingLeadState,
        error: `Too many submissions. Please wait about ${rate.retryAfterSeconds} seconds and try again.`,
      };
    }

    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.rpc("submit_marketing_inbound_lead", {
      p_kind: input.kind,
      p_contact_name: input.contactName.trim() || null,
      p_contact_email: email,
      p_contact_phone: input.contactPhone?.trim() || null,
      p_school_name: input.schoolName?.trim() || null,
      p_city: input.city?.trim() || null,
      p_subject: input.subject?.trim() || null,
      p_message: input.message?.trim() || null,
      p_payload: input.payload ?? {},
      p_source_path: input.sourcePath,
      p_honeypot: input.honeypot?.trim() || null,
    });

    if (error) {
      if (error.code === "42501") {
        return {
          ...initialSubmitMarketingLeadState,
          error: "Submission was rejected. Please try again.",
        };
      }
      return {
        ...initialSubmitMarketingLeadState,
        error:
          "Could not save your request. Please try again in a few minutes.",
      };
    }

    return {
      ...initialSubmitMarketingLeadState,
      success: {
        contactName: input.contactName.trim() || "there",
        schoolName: input.schoolName?.trim() || null,
        kind: input.kind,
      },
    };
  } catch (err) {
    if (isEnvValidationError(err)) {
      return {
        ...initialSubmitMarketingLeadState,
        error: "Please try again in a few minutes.",
      };
    }
    return {
      ...initialSubmitMarketingLeadState,
      error: "Could not save your request. Please try again in a few minutes.",
    };
  }
}
