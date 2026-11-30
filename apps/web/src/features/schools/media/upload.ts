import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  SCHOOL_MEDIA_ALLOWED_TYPES,
  SCHOOL_MEDIA_MAX_BYTES,
  type FormImageFile,
  inferImageMimeType,
} from "@/features/schools/media/file";

export type SchoolMediaKind = "logo" | "students" | "guardians" | "teachers";

/**
 * Upload an image into the school-media bucket.
 * Object path: `{schoolId}/{kind}/{uuid}.{ext}`
 */
export async function uploadSchoolMedia(input: {
  supabase: SupabaseClient;
  schoolId: string;
  kind: SchoolMediaKind;
  file: FormImageFile;
  contentType?: string | null;
}): Promise<{ ok: true; publicUrl: string } | { ok: false; error: string }> {
  const { supabase, schoolId, kind, file } = input;
  if (!file || file.size === 0) {
    return {
      ok: false,
      error:
        "The image did not upload. Use a JPEG, PNG, WebP, or GIF under 5 MB and try again.",
    };
  }
  if (file.size > SCHOOL_MEDIA_MAX_BYTES) {
    return { ok: false, error: "Image must be 5 MB or smaller." };
  }

  const contentType =
    input.contentType?.trim() ||
    inferImageMimeType(file.name, file.type) ||
    null;
  if (!contentType || !SCHOOL_MEDIA_ALLOWED_TYPES.has(contentType)) {
    return { ok: false, error: "Use a JPEG, PNG, WebP, or GIF image." };
  }

  const ext =
    contentType === "image/png"
      ? "png"
      : contentType === "image/webp"
        ? "webp"
        : contentType === "image/gif"
          ? "gif"
          : "jpg";
  const path = `${schoolId}/${kind}/${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  if (buffer.byteLength === 0) {
    return {
      ok: false,
      error:
        "The image did not upload. Use a JPEG, PNG, WebP, or GIF under 5 MB and try again.",
    };
  }

  const { error } = await supabase.storage
    .from("school-media")
    .upload(path, buffer, {
      contentType,
      upsert: false,
      cacheControl: "3600",
    });

  if (error) {
    const message = error.message || "Could not upload the image.";
    if (/row-level security|unauthorized|not allowed/i.test(message)) {
      return {
        ok: false,
        error: "You are not allowed to upload images for this school.",
      };
    }
    if (/mime|type|not supported/i.test(message)) {
      return { ok: false, error: "Use a JPEG, PNG, WebP, or GIF image." };
    }
    return { ok: false, error: message };
  }

  const { data } = supabase.storage.from("school-media").getPublicUrl(path);
  if (!data.publicUrl) {
    return { ok: false, error: "Could not resolve the uploaded image URL." };
  }

  return { ok: true, publicUrl: data.publicUrl };
}
