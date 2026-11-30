"use client";

import {
  SCHOOL_MEDIA_ALLOWED_TYPES,
  SCHOOL_MEDIA_MAX_BYTES,
  inferImageMimeType,
} from "@/features/schools/media/file";

export type SchoolMediaKind = "logo" | "students" | "guardians" | "teachers";

const UPLOAD_TIMEOUT_MS = 45_000;

type SignResponse =
  | {
      ok: true;
      path: string;
      token: string;
      signedUrl: string;
      publicUrl: string;
      contentType: string;
    }
  | { ok: false; error?: string };

/**
 * 1) Ask the app for a signed Storage upload URL (JSON only).
 * 2) PUT the file bytes straight to that URL (no Next multipart, no browser
 *    Supabase session required for the binary transfer).
 */
export async function uploadSchoolMediaClient(input: {
  schoolId: string;
  kind: SchoolMediaKind;
  file: File;
}): Promise<{ ok: true; publicUrl: string } | { ok: false; error: string }> {
  const { schoolId, kind, file } = input;

  if (!file || file.size === 0) {
    return { ok: false, error: "Choose an image file." };
  }
  if (file.size > SCHOOL_MEDIA_MAX_BYTES) {
    return { ok: false, error: "Image must be 5 MB or smaller." };
  }

  const contentType = inferImageMimeType(file.name, file.type);
  if (!contentType || !SCHOOL_MEDIA_ALLOWED_TYPES.has(contentType)) {
    return { ok: false, error: "Use a JPEG, PNG, WebP, or GIF image." };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

  try {
    const signResponse = await fetch("/api/school/media", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      credentials: "same-origin",
      signal: controller.signal,
      body: JSON.stringify({
        school_id: schoolId,
        kind,
        file_name: file.name || `upload.${contentType.split("/")[1]}`,
        content_type: contentType,
        byte_size: file.size,
      }),
    });

    let signPayload: SignResponse | null = null;
    try {
      signPayload = (await signResponse.json()) as SignResponse;
    } catch {
      signPayload = null;
    }

    if (!signResponse.ok || !signPayload || signPayload.ok !== true) {
      const error =
        signPayload && "error" in signPayload ? signPayload.error : null;
      return {
        ok: false,
        error:
          error ||
          (signResponse.status === 401
            ? "Sign in to upload images."
            : signResponse.status === 403
              ? "You are not allowed to upload images for this school."
              : "Could not prepare the image upload."),
      };
    }

    const putResponse = await fetch(signPayload.signedUrl, {
      method: "PUT",
      headers: {
        "Content-Type": signPayload.contentType || contentType,
      },
      body: file,
      signal: controller.signal,
    });

    if (!putResponse.ok) {
      let detail = "";
      try {
        detail = (await putResponse.text()).slice(0, 200);
      } catch {
        detail = "";
      }
      return {
        ok: false,
        error: detail
          ? `Could not upload the image (${putResponse.status}).`
          : "Could not upload the image to storage.",
      };
    }

    return { ok: true, publicUrl: signPayload.publicUrl };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return {
        ok: false,
        error:
          "Upload timed out. Check your connection and try a smaller image.",
      };
    }
    return {
      ok: false,
      error: "Could not upload the image. Check your connection and try again.",
    };
  } finally {
    window.clearTimeout(timer);
  }
}
