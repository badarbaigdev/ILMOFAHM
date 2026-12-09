import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { mapSupabaseSubmitError } from "./submit-error";

describe("mapSupabaseSubmitError", () => {
  it("maps missing RPC to PGRST202 guidance", () => {
    const mapped = mapSupabaseSubmitError(
      { code: "PGRST202", message: "Could not find the function" },
      "marketing_rpc",
    );
    assert.equal(mapped.code, "PGRST202");
    assert.match(mapped.hint, /migration/i);
  });

  it("maps honeypot-style 42501", () => {
    const mapped = mapSupabaseSubmitError({ code: "42501" }, "marketing_rpc");
    assert.match(mapped.userMessage, /rejected/i);
  });
});
