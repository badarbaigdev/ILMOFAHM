import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { formatSubscriptionPeriodRemaining, resolveSubscriptionPeriodRemaining } from "./subscription-period";

describe("subscription period remaining", () => {
  it("returns trial days when trial end is in the future", () => {
    const now = new Date("2026-01-01T12:00:00Z").getTime();
    const remaining = resolveSubscriptionPeriodRemaining(
      {
        status: "trial",
        trialEndsAt: "2026-01-08T12:00:00Z",
        renewalAt: null,
      },
      now,
    );
    assert.ok(remaining);
    assert.equal(remaining.kind, "trial");
    assert.equal(remaining.days, 7);
    assert.match(formatSubscriptionPeriodRemaining(remaining), /trial/);
  });
});
