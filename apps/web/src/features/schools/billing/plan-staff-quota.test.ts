import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseResolvedPlanLimits } from "./plan-limits.shared";
import { buildStaffQuotaSnapshot, remainingStaffSlots } from "./plan-staff-quota.shared";

describe("plan staff quota", () => {
  it("computes accountant remaining including pending invites", () => {
    assert.equal(remainingStaffSlots(2, 1, 1), 0);
    const limits = parseResolvedPlanLimits("standard", {});
    const snapshot = buildStaffQuotaSnapshot(limits, {
      activeStudents: 0,
      activeTeachers: 0,
      activeAccountants: 1,
      activeCampuses: 0,
      pendingTeacherInvites: 2,
      pendingAccountantInvites: 1,
    });
    assert.equal(snapshot.accountants.max, 2);
    assert.equal(snapshot.accountants.remaining, 0);
    assert.equal(snapshot.teachers.pendingInvites, 2);
    assert.equal(snapshot.teachers.remaining, 18);
  });

  it("computes teacher remaining including pending invites", () => {
    const limits = parseResolvedPlanLimits("basic", {});
    const snapshot = buildStaffQuotaSnapshot(limits, {
      activeStudents: 0,
      activeTeachers: 8,
      activeAccountants: 0,
      activeCampuses: 0,
      pendingTeacherInvites: 2,
      pendingAccountantInvites: 0,
    });
    assert.equal(snapshot.teachers.remaining, 0);
  });
});
