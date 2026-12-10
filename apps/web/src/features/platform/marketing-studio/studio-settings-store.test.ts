import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  marketingStudioSettingsFromRow,
  toStudioRenderContext,
} from "./studio-settings-store";

describe("marketingStudioSettingsFromRow", () => {
  it("merges saved email include flags into render context", () => {
    const snapshot = marketingStudioSettingsFromRow({
      document_contact: { email: "ops@school.test" },
      document_typography: {},
      email_config: {
        includes: { brand_header: false, contact_footer: false },
      },
      handout_config: {},
      business_card_config: {},
    });
    assert.equal(snapshot.document.contact.email, "ops@school.test");
    const ctx = toStudioRenderContext(snapshot);
    assert.equal(ctx.email?.includes?.brand_header, false);
    assert.equal(ctx.email?.includes?.contact_footer, false);
  });
});
