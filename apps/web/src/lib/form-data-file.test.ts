import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getFormDataUploadedFile } from "@/lib/form-data-file";

describe("getFormDataUploadedFile", () => {
  it("reads duck-typed upload entries without global File", () => {
    const upload = {
      name: "students.csv",
      size: 11,
      text: async () => "a,b,c\n1,2,3",
    };
    const form = {
      get: () => upload,
    } as unknown as FormData;

    const file = getFormDataUploadedFile(form, "file");
    assert.ok(file);
    assert.equal(file?.name, "students.csv");
    assert.equal(file?.size, 11);
  });
});
