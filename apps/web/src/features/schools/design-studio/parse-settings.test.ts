import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { defaultSchoolDesignStudioSettings } from "./defaults";
import { parseSchoolDesignStudioSettings } from "./parse-settings";

describe("parseSchoolDesignStudioSettings", () => {
  it("returns defaults for empty payload", () => {
    const parsed = parseSchoolDesignStudioSettings(null);
    assert.equal(parsed.includes.school_logo, true);
    assert.equal(parsed.templateCopy.certificate.headline, defaultSchoolDesignStudioSettings().templateCopy.certificate.headline);
  });

  it("merges includes and trims copy", () => {
    const parsed = parseSchoolDesignStudioSettings({
      includes: { school_logo: false, qr_code_placeholder: true },
      taglineText: "Learn well",
      templateCopy: {
        pamphlet: { headline: "Open day", subheadline: "Visit us", body: "Welcome" },
      },
    });
    assert.equal(parsed.includes.school_logo, false);
    assert.equal(parsed.includes.qr_code_placeholder, true);
    assert.equal(parsed.templateCopy.pamphlet.headline, "Open day");
    assert.equal(parsed.taglineText, "Learn well");
  });
});
