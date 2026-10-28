"use client";

import { useEffect, useId, useRef, useState } from "react";

import {
  uploadSchoolMediaClient,
  type SchoolMediaKind,
} from "@/features/schools/media/client-upload";
import { SCHOOL_MEDIA_MAX_BYTES } from "@/features/schools/media/file";

type Props = {
  schoolId: string;
  kind: SchoolMediaKind;
  /** Hidden field carrying the public URL (existing or freshly uploaded). */
  urlFieldName?: string;
  /** Hidden field set to "1" when the user removes the image. */
  clearFieldName?: string;
  currentUrl?: string | null;
  label?: string;
  helpText?: string;
  /** Used for initials placeholder when there is no image. */
  placeholderName?: string;
  shape?: "circle" | "rounded";
  size?: "md" | "lg";
};

export function SchoolImagePicker({
  schoolId,
  kind,
  urlFieldName = "photo_url",
  clearFieldName = "clear_photo",
  currentUrl = null,
  label = "Photo",
  helpText = "JPEG, PNG, WebP, or GIF · up to 5 MB",
  placeholderName = "",
  shape = "circle",
  size = "lg",
}: Props) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadGen = useRef(0);
  const [preview, setPreview] = useState<string | null>(currentUrl);
  const [storedUrl, setStoredUrl] = useState<string | null>(currentUrl);
  const [cleared, setCleared] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  const dim = size === "lg" ? "h-24 w-24" : "h-16 w-16";
  const radius = shape === "circle" ? "rounded-full" : "rounded-xl";

  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) {
      return;
    }
    const onSubmit = (event: Event) => {
      if (uploading) {
        event.preventDefault();
        setLocalError("Wait for the image to finish uploading.");
      }
    };
    form.addEventListener("submit", onSubmit);
    return () => form.removeEventListener("submit", onSubmit);
  }, [uploading]);

  function revokeObjectUrl(url: string | null) {
    if (url) {
      URL.revokeObjectURL(url);
    }
  }

  function openPicker() {
    if (uploading) {
      return;
    }
    inputRef.current?.click();
  }

  async function onFileChange(fileList: FileList | null) {
    const file = fileList?.[0];
    setLocalError(null);
    if (!file) {
      return;
    }
    if (file.size > SCHOOL_MEDIA_MAX_BYTES) {
      setLocalError("Image must be 5 MB or smaller.");
      if (inputRef.current) {
        inputRef.current.value = "";
      }
      return;
    }
    if (file.type && !file.type.startsWith("image/")) {
      setLocalError("Choose an image file.");
      if (inputRef.current) {
        inputRef.current.value = "";
      }
      return;
    }

    const gen = ++uploadGen.current;
    revokeObjectUrl(objectUrl);
    const nextPreview = URL.createObjectURL(file);
    setObjectUrl(nextPreview);
    setPreview(nextPreview);
    setCleared(false);
    setUploading(true);

    try {
      const uploaded = await uploadSchoolMediaClient({
        schoolId,
        kind,
        file,
      });

      if (gen !== uploadGen.current) {
        return;
      }

      if (!uploaded.ok) {
        revokeObjectUrl(nextPreview);
        setObjectUrl(null);
        setPreview(storedUrl ?? currentUrl);
        setLocalError(uploaded.error);
        return;
      }

      revokeObjectUrl(nextPreview);
      setObjectUrl(null);
      setStoredUrl(uploaded.publicUrl);
      setPreview(uploaded.publicUrl);
      setCleared(false);
      setLocalError(null);
    } catch {
      if (gen !== uploadGen.current) {
        return;
      }
      revokeObjectUrl(nextPreview);
      setObjectUrl(null);
      setPreview(storedUrl ?? currentUrl);
      setLocalError("Could not upload the image. Try again.");
    } finally {
      if (gen === uploadGen.current) {
        setUploading(false);
      }
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  function clearImage() {
    if (uploading) {
      return;
    }
    uploadGen.current += 1;
    revokeObjectUrl(objectUrl);
    setObjectUrl(null);
    setPreview(null);
    setStoredUrl(null);
    setCleared(true);
    setLocalError(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  const initials =
    placeholderName
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?";

  const submittedUrl = cleared ? "" : (storedUrl ?? "");

  return (
    <div className="space-y-2">
      <p className="block text-sm font-medium text-ink">{label}</p>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={openPicker}
          disabled={uploading}
          className={`relative ${dim} ${radius} shrink-0 overflow-hidden border border-line bg-[#dce8e6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal disabled:opacity-60`}
          aria-label={
            preview
              ? `Change ${label.toLowerCase()}`
              : `Add ${label.toLowerCase()}`
          }
        >
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt=""
              className="h-full w-full object-cover"
              onError={() => {
                setPreview(null);
              }}
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-lg font-semibold text-teal">
              {initials}
            </span>
          )}
          <span className="absolute inset-x-0 bottom-0 bg-ink/65 py-1 text-center text-[0.65rem] font-medium text-white">
            {uploading ? "Uploading…" : preview ? "Change" : "Upload"}
          </span>
        </button>

        <div className="min-w-0 space-y-2">
          <p className="text-sm text-muted">
            {uploading ? "Uploading image…" : helpText}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openPicker}
              disabled={uploading}
              className="rounded-md border border-line bg-paper px-3 py-1.5 text-sm font-medium text-ink hover:border-teal disabled:opacity-60"
            >
              Choose image
            </button>
            {preview || currentUrl ? (
              <button
                type="button"
                onClick={clearImage}
                disabled={uploading}
                className="rounded-md px-3 py-1.5 text-sm text-muted hover:text-ink disabled:opacity-60"
              >
                Remove
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* File is uploaded via /api/school/media; only the public URL is submitted. */}
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif"
        className="sr-only"
        onChange={(event) => {
          void onFileChange(event.target.files);
        }}
      />
      <input type="hidden" name={urlFieldName} value={submittedUrl} />
      {cleared ? (
        <input type="hidden" name={clearFieldName} value="1" />
      ) : null}
      {localError ? (
        <p role="alert" className="text-sm text-red-700">
          {localError}
        </p>
      ) : null}
      {uploading ? (
        <p role="status" className="text-sm text-teal">
          Image uploading — save after it finishes.
        </p>
      ) : null}
    </div>
  );
}
