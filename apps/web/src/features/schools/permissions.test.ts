import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  schoolRoleHasPermission,
  SCHOOL_INVITE_ROLES,
  isSchoolInviteRole,
} from "./permissions";

describe("school permission matrix", () => {
  it("gives owners and admins membership invite rights", () => {
    assert.equal(schoolRoleHasPermission("owner", "membership.invite"), true);
    assert.equal(schoolRoleHasPermission("admin", "membership.invite"), true);
    assert.equal(
      schoolRoleHasPermission("admin", "class_assignment.manage"),
      true,
    );
  });

  it("denies invite and status manage for teacher/accountant/staff", () => {
    for (const role of ["teacher", "accountant", "staff"] as const) {
      assert.equal(schoolRoleHasPermission(role, "membership.invite"), false);
      assert.equal(
        schoolRoleHasPermission(role, "membership.manage_status"),
        false,
      );
      assert.equal(
        schoolRoleHasPermission(role, "membership.manage_role"),
        false,
      );
      assert.equal(
        schoolRoleHasPermission(role, "class_assignment.manage"),
        false,
      );
    }
  });

  it("allows staff to read memberships but not teachers", () => {
    assert.equal(schoolRoleHasPermission("staff", "membership.read"), true);
    assert.equal(schoolRoleHasPermission("teacher", "membership.read"), false);
  });

  it("restricts school logs to owners and admins", () => {
    assert.equal(schoolRoleHasPermission("owner", "school.log.read"), true);
    assert.equal(schoolRoleHasPermission("admin", "school.log.read"), true);
    assert.equal(schoolRoleHasPermission("teacher", "school.log.read"), false);
    assert.equal(schoolRoleHasPermission("staff", "school.log.read"), false);
  });

  it("restricts setup and settings to managers", () => {
    assert.equal(schoolRoleHasPermission("owner", "school.setup.manage"), true);
    assert.equal(
      schoolRoleHasPermission("admin", "school.settings.manage"),
      true,
    );
    assert.equal(
      schoolRoleHasPermission("teacher", "school.setup.manage"),
      false,
    );
    assert.equal(
      schoolRoleHasPermission("accountant", "school.settings.manage"),
      false,
    );
  });

  it("allows teachers to manage students and guardians in app layer", () => {
    assert.equal(schoolRoleHasPermission("teacher", "student.read"), true);
    assert.equal(schoolRoleHasPermission("teacher", "student.manage"), true);
    assert.equal(schoolRoleHasPermission("teacher", "guardian.read"), true);
    assert.equal(schoolRoleHasPermission("teacher", "guardian.manage"), true);
    assert.equal(schoolRoleHasPermission("teacher", "student_card.read"), true);
    assert.equal(
      schoolRoleHasPermission("teacher", "student_card.manage"),
      true,
    );
    assert.equal(schoolRoleHasPermission("teacher", "teacher.read"), false);
    assert.equal(schoolRoleHasPermission("teacher", "fee.read"), false);
    assert.equal(schoolRoleHasPermission("teacher", "inventory.read"), false);
  });

  it("allows accountants fee access only plus student read", () => {
    assert.equal(schoolRoleHasPermission("accountant", "fee.manage"), true);
    assert.equal(schoolRoleHasPermission("accountant", "fee.read"), true);
    assert.equal(schoolRoleHasPermission("accountant", "student.read"), true);
    assert.equal(
      schoolRoleHasPermission("accountant", "student.manage"),
      false,
    );
    assert.equal(schoolRoleHasPermission("accountant", "guardian.read"), false);
    assert.equal(
      schoolRoleHasPermission("accountant", "attendance.read"),
      false,
    );
    assert.equal(schoolRoleHasPermission("accountant", "exam.read"), false);
  });

  it("allows teachers to manage attendance but not exams", () => {
    assert.equal(schoolRoleHasPermission("teacher", "attendance.manage"), true);
    assert.equal(schoolRoleHasPermission("teacher", "exam.read"), true);
    assert.equal(schoolRoleHasPermission("teacher", "exam.manage"), false);
  });

  it("allows teachers to manage class structure but not full academic admin", () => {
    assert.equal(
      schoolRoleHasPermission("teacher", "academic.structure.manage"),
      true,
    );
    assert.equal(schoolRoleHasPermission("teacher", "academic.manage"), false);
    assert.equal(
      schoolRoleHasPermission("admin", "academic.structure.manage"),
      true,
    );
    assert.equal(
      schoolRoleHasPermission("staff", "academic.structure.manage"),
      false,
    );
  });

  it("allows staff inventory manage and broad read modules", () => {
    assert.equal(schoolRoleHasPermission("staff", "inventory.manage"), true);
    assert.equal(schoolRoleHasPermission("staff", "fee.read"), true);
    assert.equal(schoolRoleHasPermission("staff", "fee.manage"), false);
  });
});

describe("school invite roles", () => {
  it("allows staff roles and rejects owner", () => {
    for (const role of SCHOOL_INVITE_ROLES) {
      assert.equal(isSchoolInviteRole(role), true);
    }
    assert.equal(isSchoolInviteRole("owner"), false);
    assert.equal(isSchoolInviteRole("guardian"), false);
  });
});
