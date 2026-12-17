import type { MarketingLeadKind } from "@/features/marketing-inbound/types";

export function marketingLeadDetailBasePath(kind: MarketingLeadKind): string {
  switch (kind) {
    case "contact":
      return "/platform/marketing/contact";
    case "free_trial":
      return "/platform/marketing/free-trials";
    case "demo_booking":
    case "demo_request":
      return "/platform/marketing/demo-bookings";
    default:
      return "/platform/marketing/contact";
  }
}
