import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  MarketingLeadKind,
  MarketingLeadRow,
  MarketingLeadStatus,
} from "./types";

type LeadRowDb = {
  id: string;
  kind: MarketingLeadKind;
  status: MarketingLeadStatus;
  contact_name: string | null;
  contact_email: string;
  contact_phone: string | null;
  school_name: string | null;
  city: string | null;
  subject: string | null;
  message: string | null;
  payload: Record<string, unknown> | null;
  source_path: string | null;
  operator_notes: string | null;
  created_at: string;
  updated_at: string;
};

function mapRow(row: LeadRowDb): MarketingLeadRow {
  return {
    id: row.id,
    kind: row.kind,
    status: row.status,
    contactName: row.contact_name,
    contactEmail: row.contact_email,
    contactPhone: row.contact_phone,
    schoolName: row.school_name,
    city: row.city,
    subject: row.subject,
    message: row.message,
    payload: row.payload ?? {},
    sourcePath: row.source_path,
    operatorNotes: row.operator_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listMarketingLeads(
  supabase: SupabaseClient,
  options: {
    kind?: MarketingLeadKind;
    status?: MarketingLeadStatus | "all";
    limit?: number;
  },
): Promise<MarketingLeadRow[]> {
  let query = supabase
    .from("marketing_inbound_leads")
    .select(
      "id, kind, status, contact_name, contact_email, contact_phone, school_name, city, subject, message, payload, source_path, operator_notes, created_at, updated_at",
    )
    .order("created_at", { ascending: false });

  if (options.kind) {
    query = query.eq("kind", options.kind);
  }
  if (options.status && options.status !== "all") {
    query = query.eq("status", options.status);
  }
  if (options.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;
  if (error) {
    throw error;
  }
  return (data as LeadRowDb[]).map(mapRow);
}

export async function getMarketingLead(
  supabase: SupabaseClient,
  id: string,
): Promise<MarketingLeadRow | null> {
  const { data, error } = await supabase
    .from("marketing_inbound_leads")
    .select(
      "id, kind, status, contact_name, contact_email, contact_phone, school_name, city, subject, message, payload, source_path, operator_notes, created_at, updated_at",
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw error;
  }
  return data ? mapRow(data as LeadRowDb) : null;
}
