import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  formatSchoolOwnerLoginEmail,
  isValidSchoolProvisionSlug,
} from "./provision-slug";

describe("school provision slug", () => {
  it("formats owner login email", () => {
    assert.equal(
      formatSchoolOwnerLoginEmail("allied"),
      "allied.school@ilmofahm.com",
    );
    assert.equal(
      formatSchoolOwnerLoginEmail("allied", "academy"),
      "allied.academy@ilmofahm.com",
    );
    assert.equal(
      formatSchoolOwnerLoginEmail("allied", "campus"),
      "allied.campus@ilmofahm.com",
    );
  });

  it("rejects reserved slugs", () => {
    assert.equal(isValidSchoolProvisionSlug("admin"), false);
    assert.equal(isValidSchoolProvisionSlug("allied-school"), true);
  });
});
