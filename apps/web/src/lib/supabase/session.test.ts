import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isStaleAuthSessionError } from "./session";

describe("isStaleAuthSessionError", () => {
  it("detects refresh_token_not_found", () => {
    assert.equal(isStaleAuthSessionError({ code: "refresh_token_not_found", message: "Invalid Refresh Token" }), true);
  });

  it("ignores unrelated auth errors", () => {
    assert.equal(isStaleAuthSessionError({ code: "bad_jwt", message: "jwt expired" }), false);
  });
});
