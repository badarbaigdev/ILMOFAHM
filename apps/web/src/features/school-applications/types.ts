import type { MarketingFormSuccessDetails } from "@/features/marketing-inbound/types";

export type SubmitSchoolApplicationState = {
  error: string | null;
  errorCode: string | null;
  errorHint: string | null;
  success: MarketingFormSuccessDetails | null;
  fieldErrors: Record<string, string>;
};

export const initialSubmitSchoolApplicationState: SubmitSchoolApplicationState =
  {
    error: null,
    errorCode: null,
    errorHint: null,
    success: null,
    fieldErrors: {},
  };
