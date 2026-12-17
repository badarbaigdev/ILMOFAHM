import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildMarketingLeadEmailPreview } from "@/features/marketing-inbound/lead-email-preview";
import type { MarketingLeadRow } from "@/features/marketing-inbound/types";

const baseLead: MarketingLeadRow = {
  id: "00000000-0000-4000-8000-000000000001",
  kind: "free_trial",
  status: "new",
  contactName: "Test User",
  contactEmail: "test@example.com",
  contactPhone: null,
  schoolName: "Sample School",
  city: null,
  subject: null,
  message: null,
  payload: {},
  sourcePath: "/free-trial",
  operatorNotes: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe("buildMarketingLeadEmailPreview", () => {
  it("uses trial welcome template for free trial leads", () => {
    const preview = buildMarketingLeadEmailPreview(baseLead, {
      email: {
        includes: {
          brand_header: true,
          contact_footer: false,
          school_logo: false,
          school_name_in_body: true,
          tagline_in_footer: false,
          email_in_footer: false,
          phone_in_footer: false,
          whatsapp_in_footer: false,
        },
        schoolLogoUrl: "",
      },
    });
    assert.equal(preview.templateName, "Free trial welcome");
    assert.ok(preview.html?.includes("Test User"));
    assert.ok(preview.disabledIncludes.includes("Contact footer block"));
  });
});
