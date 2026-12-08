import type { MarketingFormSuccessDetails } from "@/features/marketing-inbound/types";

export type SubmitSchoolApplicationState = {
  error: string | null;
  success: MarketingFormSuccessDetails | null;
  fieldErrors: Record<string, string>;
};

export const initialSubmitSchoolApplicationState: SubmitSchoolApplicationState =
  {
    error: null,
    success: null,
    fieldErrors: {},
  };
