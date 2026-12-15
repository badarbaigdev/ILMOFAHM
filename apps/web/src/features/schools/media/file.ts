/**
 * Shared helpers for reading image files from FormData in server actions.
 * Kept free of server-only so unit tests can import it.
 */

export const SCHOOL_MEDIA_MAX_BYTES = 5 * 1024 * 1024;

export const SCHOOL_MEDIA_ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export const SCHOOL_MEDIA_ACCEPT =
  "image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif";

export const SCHOOL_MEDIA_HELP_TEXT = "JPEG, PNG, WebP, or GIF · up to 5 MB";

export const SCHOOL_MEDIA_PHOTO_BULK_NOTE =
  "Profile photos are not included in bulk CSV files.";

const EXT_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

export function inferImageMimeType(
  fileName: string,
  declaredType: string,
): string | null {
  const declared = declaredType.trim().toLowerCase();
  if (SCHOOL_MEDIA_ALLOWED_TYPES.has(declared)) {
    return declared;
  }
  const ext = fileName.split(".").pop()?.trim().toLowerCase() ?? "";
  return EXT_TO_MIME[ext] ?? null;
}

export function validateSchoolImageFile(input: {
  name: string;
  size: number;
  type: string;
}): string | null {
  if (!input.size) {
    return "Choose an image file.";
  }
  if (input.size > SCHOOL_MEDIA_MAX_BYTES) {
    return "Image must be 5 MB or smaller.";
  }
  const contentType = inferImageMimeType(input.name, input.type);
  if (!contentType || !SCHOOL_MEDIA_ALLOWED_TYPES.has(contentType)) {
    return "Use a JPEG, PNG, WebP, or GIF image.";
  }
  return null;
}

export type FormImageFile = {
  name: string;
  size: number;
  type: string;
  arrayBuffer: () => Promise<ArrayBuffer>;
};

export type FormImageFileResult =
  | { kind: "none" }
  | { kind: "empty"; error: string }
  | { kind: "file"; file: FormImageFile; contentType: string };

function asUploadedFile(
  value: FormDataEntryValue | null,
): FormImageFile | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  // Prefer instanceof when the platform provides File (browser / recent Node).
  if (typeof File !== "undefined" && value instanceof File) {
    return value;
  }
  const candidate = value as {
    name?: unknown;
    size?: unknown;
    type?: unknown;
    arrayBuffer?: unknown;
  };
  if (
    typeof candidate.name === "string" &&
    typeof candidate.size === "number" &&
    typeof candidate.arrayBuffer === "function"
  ) {
    return {
      name: candidate.name,
      size: candidate.size,
      type: typeof candidate.type === "string" ? candidate.type : "",
      arrayBuffer: candidate.arrayBuffer as () => Promise<ArrayBuffer>,
    };
  }
  return null;
}

/**
 * Read an optional image field. Distinguishes "no file chosen" from a
 * truncated/empty upload (name present, 0 bytes) which Next can produce when
 * the action body size limit is too low.
 */
export function readFormImageFile(
  formData: FormData,
  fieldName: string,
): FormImageFileResult {
  const value = asUploadedFile(formData.get(fieldName));
  if (!value || (!value.name && value.size === 0)) {
    return { kind: "none" };
  }

  if (value.size === 0) {
    return {
      kind: "empty",
      error:
        "The image did not upload. Use a JPEG, PNG, WebP, or GIF under 5 MB and try again.",
    };
  }

  if (value.size > SCHOOL_MEDIA_MAX_BYTES) {
    return {
      kind: "empty",
      error: "Image must be 5 MB or smaller.",
    };
  }

  const contentType = inferImageMimeType(value.name, value.type);
  if (!contentType) {
    return {
      kind: "empty",
      error: "Use a JPEG, PNG, WebP, or GIF image.",
    };
  }

  return { kind: "file", file: value, contentType };
}

export function resolvePhotoUrlFromForm(
  formData: FormData,
  options: {
    fileField?: string;
    urlField?: string;
    clearField?: string;
  } = {},
):
  | {
      ok: true;
      photoUrl: string | null;
      file: FormImageFile | null;
      contentType: string | null;
    }
  | { ok: false; error: string } {
  const fileField = options.fileField ?? "photo";
  const urlField = options.urlField ?? "photo_url";
  const clearField = options.clearField ?? "clear_photo";

  const clear =
    String(formData.get(clearField) ?? "").trim() === "1" ||
    String(formData.get(clearField) ?? "").trim() === "true";

  const image = readFormImageFile(formData, fileField);
  if (image.kind === "empty") {
    return { ok: false, error: image.error };
  }
  if (image.kind === "file") {
    return {
      ok: true,
      photoUrl: null,
      file: image.file,
      contentType: image.contentType,
    };
  }

  if (clear) {
    return { ok: true, photoUrl: null, file: null, contentType: null };
  }

  const existing = String(formData.get(urlField) ?? "").trim() || null;
  return { ok: true, photoUrl: existing, file: null, contentType: null };
}
