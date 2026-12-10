import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { schoolConsoleNavForProspect } from "./school-console-nav";

describe("schoolConsoleNavForProspect", () => {
  it("disables module links but keeps account", () => {
    const groups = schoolConsoleNavForProspect();
    const items = groups.flatMap((g) => g.items);
    assert.ok(items.length > 0);
    const account = items.find((i) => i.href === "/school/account");
    assert.ok(account);
    assert.equal(account.disabled, false);
    const dashboard = items.find((i) => i.href === "/school");
    assert.ok(dashboard);
    assert.equal(dashboard.disabled, true);
  });
});
