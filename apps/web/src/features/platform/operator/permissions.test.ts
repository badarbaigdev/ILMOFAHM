import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  PLATFORM_PERMISSIONS,
  platformOperatorHasPermission,
} from "./permissions";

describe("platformOperatorHasPermission", () => {
  it("includes public site permissions for active operators", () => {
    for (const permission of [
      "platform.public_site.read",
      "platform.public_site.manage",
      "platform.marketing.read",
      "platform.marketing.manage",
      "platform.system.read",
    ] as const) {
      assert.equal(platformOperatorHasPermission(permission), true);
      assert.ok(PLATFORM_PERMISSIONS.includes(permission));
    }
  });
});
