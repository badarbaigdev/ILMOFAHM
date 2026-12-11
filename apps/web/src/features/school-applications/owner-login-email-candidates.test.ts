import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  listOwnerLoginEmailCandidates,
  recommendedOwnerLoginLabel,
} from "./owner-login-email-candidates";

describe("owner login email candidates", () => {
  it("lists four system addresses for a slug", () => {
    const list = listOwnerLoginEmailCandidates("allied", "school");
    assert.equal(list.length, 4);
    assert.deepEqual(
      list.map((c) => c.email),
      [
        "allied.school@ilmofahm.com",
        "allied.academy@ilmofahm.com",
        "allied.campus@ilmofahm.com",
        "allied.institute@ilmofahm.com",
      ],
    );
  });

  it("recommends academy for academy applications", () => {
    assert.equal(recommendedOwnerLoginLabel("academy"), "academy");
    const list = listOwnerLoginEmailCandidates("allied", "academy");
    assert.equal(list.find((c) => c.recommended)?.label, "academy");
  });
});
