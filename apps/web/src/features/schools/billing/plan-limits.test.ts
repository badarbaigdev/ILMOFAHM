import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { canAddAccountant, canAddActiveStudent, canAddTeacher, parseResolvedPlanLimits, planHasModule } from "./plan-limits";

describe("parseResolvedPlanLimits", () => {
  it("applies basic staff caps and disables exams on basic", () => {
    const limits = parseResolvedPlanLimits("basic", {});
    assert.equal(limits.maxStudents, 200);
    assert.equal(limits.maxTeachers, 10);
    assert.equal(limits.maxAccountants, 1);
    assert.equal(planHasModule(limits, "exams"), false);
    assert.equal(planHasModule(limits, "attendance"), true);
    assert.equal(planHasModule(limits, "settings_branding"), false);
    assert.equal(planHasModule(limits, "settings_profile"), true);
  });

  it("respects entitlement overrides from subscription", () => {
    const limits = parseResolvedPlanLimits("standard", {
      max_teachers: 25,
      modules: { inventory: false },
    });
    assert.equal(limits.maxTeachers, 25);
    assert.equal(planHasModule(limits, "inventory"), false);
    assert.equal(planHasModule(limits, "exams"), true);
  });
});

describe("capacity helpers", () => {
  it("blocks adds when at cap", () => {
    const limits = parseResolvedPlanLimits("basic", {});
    const usage = {
      activeStudents: 200,
      activeTeachers: 10,
      activeAccountants: 1,
      activeCampuses: 1,
      pendingTeacherInvites: 0,
      pendingAccountantInvites: 0,
    };
    assert.equal(canAddActiveStudent(limits, usage), false);
    assert.equal(canAddTeacher(limits, usage), false);
    assert.equal(canAddAccountant(limits, usage), false);
  });

  it("counts pending teacher invites toward the cap", () => {
    const limits = parseResolvedPlanLimits("basic", {});
    const usage = {
      activeStudents: 0,
      activeTeachers: 9,
      activeAccountants: 0,
      activeCampuses: 0,
      pendingTeacherInvites: 1,
      pendingAccountantInvites: 0,
    };
    assert.equal(canAddTeacher(limits, usage), false);
  });

  it("counts pending accountant invites toward the cap", () => {
    const limits = parseResolvedPlanLimits("basic", {});
    const usage = {
      activeStudents: 0,
      activeTeachers: 0,
      activeAccountants: 0,
      activeCampuses: 0,
      pendingTeacherInvites: 0,
      pendingAccountantInvites: 1,
    };
    assert.equal(canAddAccountant(limits, usage), false);
  });
});
