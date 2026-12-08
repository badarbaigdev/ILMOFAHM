import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getWhatsAppTrialHref } from "./whatsapp-trial";

describe("getWhatsAppTrialHref", () => {
  it("uses env override when set", () => {
    const previous = process.env.NEXT_PUBLIC_WHATSAPP_TRIAL_URL;
    process.env.NEXT_PUBLIC_WHATSAPP_TRIAL_URL = "https://example.com/wa";
    try {
      assert.equal(getWhatsAppTrialHref(), "https://example.com/wa");
    } finally {
      if (previous === undefined) {
        delete process.env.NEXT_PUBLIC_WHATSAPP_TRIAL_URL;
      } else {
        process.env.NEXT_PUBLIC_WHATSAPP_TRIAL_URL = previous;
      }
    }
  });

  it("builds wa.me default when env is unset", () => {
    const previous = process.env.NEXT_PUBLIC_WHATSAPP_TRIAL_URL;
    delete process.env.NEXT_PUBLIC_WHATSAPP_TRIAL_URL;
    try {
      const href = getWhatsAppTrialHref();
      assert.match(href, /^https:\/\/wa\.me\/923000000000\?text=/);
    } finally {
      if (previous !== undefined) {
        process.env.NEXT_PUBLIC_WHATSAPP_TRIAL_URL = previous;
      }
    }
  });
});
