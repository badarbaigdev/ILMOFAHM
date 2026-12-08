export const MARKETING_LEAD_KINDS = [
  "demo_booking",
  "free_trial",
  "contact",
  "demo_request",
] as const;

export type MarketingLeadKind = (typeof MARKETING_LEAD_KINDS)[number];

export const MARKETING_LEAD_STATUSES = [
  "new",
  "in_progress",
  "closed",
  "spam",
] as const;

export type MarketingLeadStatus = (typeof MARKETING_LEAD_STATUSES)[number];

export type MarketingFormSuccessDetails = {
  contactName: string;
  schoolName: string | null;
  kind:
    | "contact"
    | "free_trial"
    | "demo_booking"
    | "demo_request"
    | "school_registration";
};

export type SubmitMarketingLeadState = {
  error: string | null;
  success: MarketingFormSuccessDetails | null;
  fieldErrors: Record<string, string>;
};

export const initialSubmitMarketingLeadState: SubmitMarketingLeadState = {
  error: null,
  success: null,
  fieldErrors: {},
};

export type MarketingLeadRow = {
  id: string;
  kind: MarketingLeadKind;
  status: MarketingLeadStatus;
  contactName: string | null;
  contactEmail: string;
  contactPhone: string | null;
  schoolName: string | null;
  city: string | null;
  subject: string | null;
  message: string | null;
  payload: Record<string, unknown>;
  sourcePath: string | null;
  operatorNotes: string | null;
  createdAt: string;
  updatedAt: string;
};
