import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isAuthUnreachableError, isStaleAuthSessionError } from "./session";

describe("isAuthUnreachableError", () => {
  it("detects AuthRetryableFetchError", () => {
    assert.equal(
      isAuthUnreachableError({
        name: "AuthRetryableFetchError",
        status: 0,
        message: "fetch failed",
      }),
      true,
    );
  });
});

describe("isStaleAuthSessionError", () => {
  it("detects refresh_token_not_found", () => {
    assert.equal(isStaleAuthSessionError({ code: "refresh_token_not_found", message: "Invalid Refresh Token" }), true);
  });

  it("ignores unrelated auth errors", () => {
    assert.equal(isStaleAuthSessionError({ code: "bad_jwt", message: "jwt expired" }), false);
  });
});
