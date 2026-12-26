import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { resolveSchoolSubscriptionAccess } from "./subscription-access.shared";

describe("resolveSchoolSubscriptionAccess", () => {
  it("marks expired subscriptions as write blocked with gate", () => {
    const access = resolveSchoolSubscriptionAccess({
      planId: "basic",
      planName: "Basic",
      status: "expired",
      trialEndsAt: "2020-01-01T00:00:00Z",
      renewalAt: null,
    });
    assert.equal(access?.phase, "expired");
    assert.equal(access?.writesBlocked, true);
    assert.equal(access?.showExpiredGate, true);
  });

  it("shows trial countdown for active trial with end date", () => {
    const future = new Date(Date.now() + 5 * 86_400_000).toISOString();
    const access = resolveSchoolSubscriptionAccess({
      planId: "premium",
      planName: "Premium",
      status: "trial",
      trialEndsAt: future,
      renewalAt: null,
    });
    assert.equal(access?.phase, "trialing");
    assert.equal(access?.showTrialCountdown, true);
    assert.equal(access?.writesBlocked, false);
  });

  it("treats trial without end date as pending start", () => {
    const access = resolveSchoolSubscriptionAccess({
      planId: "basic",
      planName: "Basic",
      status: "trial",
      trialEndsAt: null,
      renewalAt: null,
    });
    assert.equal(access?.phase, "trial_pending_start");
    assert.equal(access?.showTrialCountdown, true);
  });
});
