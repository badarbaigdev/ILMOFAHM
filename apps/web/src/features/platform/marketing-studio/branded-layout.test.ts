import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  escapeHtml,
  renderBrandedEmailDocument,
  renderBrandedHandoutDocument,
} from "./branded-layout";
import {
  defaultEmailStudioConfig,
  defaultHandoutPrintConfig,
} from "./studio-defaults";

describe("branded-layout", () => {
  it("escapes html in contact fields", () => {
    const html = renderBrandedEmailDocument("<p>Hi</p>", {
      contact: {
        email: "a<b>@test.com",
        phone: "+1",
        whatsappLabel: "WA",
        whatsappUrl: "https://example.com",
      },
    });
    assert.match(html, /a&lt;b&gt;@test\.com/);
    assert.equal(escapeHtml("<script>"), "&lt;script&gt;");
  });

  it("omits email header when disabled", () => {
    const html = renderBrandedEmailDocument("<p>Body</p>", {
      email: {
        includes: {
          ...defaultEmailStudioConfig().includes,
          brand_header: false,
          contact_footer: false,
        },
      },
    });
    assert.doesNotMatch(html, /INSTITUTIONAL TECHNOLOGY/);
  });

  it("renders handout sections based on config", () => {
    const minimal = renderBrandedHandoutDocument(
      {
        ...defaultHandoutPrintConfig(),
        sections: {
          tagline: false,
          descriptor: false,
          voice: false,
          feature_bullets: false,
          playbook_cards: false,
          contact_footer: true,
        },
        bulletLines: [],
        playbookCardIndices: [],
      },
      {
        contact: {
          email: "sales@ilmofahm.com",
          phone: "+92 42 0000000",
          whatsappLabel: "WhatsApp",
          whatsappUrl: "https://wa.me/92300",
        },
      },
    );
    assert.match(minimal, /sales@ilmofahm\.com/);
    assert.doesNotMatch(minimal, /School-isolated/);
  });
});
