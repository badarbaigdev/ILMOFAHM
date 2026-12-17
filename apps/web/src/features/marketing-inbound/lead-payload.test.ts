import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { marketingLeadProvisionedSchoolId } from "@/features/marketing-inbound/lead-payload";

describe("marketingLeadProvisionedSchoolId", () => {
  it("reads provisioned school id from payload", () => {
    assert.equal(marketingLeadProvisionedSchoolId({ provisioned_school_id: "abc" }), "abc");
    assert.equal(marketingLeadProvisionedSchoolId({}), null);
  });
});
