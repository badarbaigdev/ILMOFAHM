import assert from "node:assert/strict";
import { File } from "node:buffer";
import { describe, it } from "node:test";

import {
  inferImageMimeType,
  readFormImageFile,
  resolvePhotoUrlFromForm,
} from "./file";

describe("inferImageMimeType", () => {
  it("prefers a valid declared type", () => {
    assert.equal(inferImageMimeType("x.bin", "image/png"), "image/png");
  });

  it("infers from extension when type is missing", () => {
    assert.equal(inferImageMimeType("portrait.JPEG", ""), "image/jpeg");
    assert.equal(
      inferImageMimeType("mark.webp", "application/octet-stream"),
      "image/webp",
    );
  });

  it("rejects unknown types", () => {
    assert.equal(inferImageMimeType("doc.pdf", "application/pdf"), null);
  });
});

function appendFile(form: FormData, name: string, file: File) {
  // node:buffer File vs DOM Blob typings disagree under current @types/node.
  form.set(name, file as unknown as Blob);
}

describe("readFormImageFile", () => {
  it("returns none when no file is chosen", () => {
    const form = new FormData();
    appendFile(form, "photo", new File([], "", { type: "image/jpeg" }));
    assert.equal(readFormImageFile(form, "photo").kind, "none");
  });

  it("flags truncated named empty uploads", () => {
    const form = new FormData();
    appendFile(
      form,
      "photo",
      new File([], "portrait.jpg", { type: "image/jpeg" }),
    );
    const result = readFormImageFile(form, "photo");
    assert.equal(result.kind, "empty");
  });

  it("accepts a normal image file", () => {
    const form = new FormData();
    appendFile(
      form,
      "photo",
      new File([Uint8Array.from([1, 2, 3])], "portrait.jpg", {
        type: "image/jpeg",
      }),
    );
    const result = readFormImageFile(form, "photo");
    assert.equal(result.kind, "file");
    if (result.kind === "file") {
      assert.equal(result.contentType, "image/jpeg");
    }
  });
});

describe("resolvePhotoUrlFromForm", () => {
  it("keeps the existing url when no file and not cleared", () => {
    const form = new FormData();
    form.set("photo_url", "https://cdn.example.test/a.jpg");
    const result = resolvePhotoUrlFromForm(form);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.photoUrl, "https://cdn.example.test/a.jpg");
      assert.equal(result.file, null);
    }
  });

  it("clears when clear_photo is set", () => {
    const form = new FormData();
    form.set("photo_url", "https://cdn.example.test/a.jpg");
    form.set("clear_photo", "1");
    const result = resolvePhotoUrlFromForm(form);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.photoUrl, null);
    }
  });
});
