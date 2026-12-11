import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildPostSchoolInviteRedirect } from "./post-invite-redirect";

describe("buildPostSchoolInviteRedirect", () => {
  it("sends managers with pending setup to the setup wizard", () => {
    const path = buildPostSchoolInviteRedirect({
      schoolId: "11111111-1111-1111-1111-111111111111",
      role: "owner",
      schoolStatus: "pending_setup",
      setupCompletedAt: null,
    });
    assert.equal(
      path,
      "/school/setup?school=11111111-1111-1111-1111-111111111111",
    );
  });

  it("sends teachers to the school home even when setup is incomplete", () => {
    const path = buildPostSchoolInviteRedirect({
      schoolId: "11111111-1111-1111-1111-111111111111",
      role: "teacher",
      schoolStatus: "pending_setup",
      setupCompletedAt: null,
    });
    assert.equal(path, "/school?school=11111111-1111-1111-1111-111111111111");
  });

  it("sends managers with completed setup to the school home", () => {
    const path = buildPostSchoolInviteRedirect({
      schoolId: "11111111-1111-1111-1111-111111111111",
      role: "admin",
      schoolStatus: "active",
      setupCompletedAt: "2026-01-01T00:00:00.000Z",
    });
    assert.equal(path, "/school?school=11111111-1111-1111-1111-111111111111");
  });

  it("preserves setPassword on the destination", () => {
    const path = buildPostSchoolInviteRedirect({
      schoolId: "11111111-1111-1111-1111-111111111111",
      role: "teacher",
      schoolStatus: "active",
      setupCompletedAt: "2026-01-01T00:00:00.000Z",
      mustSetPassword: true,
    });
    assert.equal(
      path,
      "/school?school=11111111-1111-1111-1111-111111111111&setPassword=1",
    );
  });
});
