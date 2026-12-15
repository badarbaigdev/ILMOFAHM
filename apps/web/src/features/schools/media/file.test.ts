import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  SCHOOL_MEDIA_MAX_BYTES,
  inferImageMimeType,
  validateSchoolImageFile,
} from "@/features/schools/media/file";

describe("validateSchoolImageFile", () => {
  it("accepts allowed types under size limit", () => {
    assert.equal(
      validateSchoolImageFile({
        name: "photo.jpg",
        size: 1000,
        type: "image/jpeg",
      }),
      null,
    );
  });

  it("rejects oversize files", () => {
    assert.match(
      validateSchoolImageFile({
        name: "big.png",
        size: SCHOOL_MEDIA_MAX_BYTES + 1,
        type: "image/png",
      }) ?? "",
      /5 MB/,
    );
  });

  it("rejects svg and generic image mime", () => {
    assert.equal(
      validateSchoolImageFile({
        name: "icon.svg",
        size: 100,
        type: "image/svg+xml",
      }),
      "Use a JPEG, PNG, WebP, or GIF image.",
    );
    assert.equal(
      validateSchoolImageFile({
        name: "scan.heic",
        size: 100,
        type: "image/heic",
      }),
      "Use a JPEG, PNG, WebP, or GIF image.",
    );
  });

  it("infers type from extension when browser omits mime", () => {
    assert.equal(inferImageMimeType("avatar.webp", ""), "image/webp");
  });
});
