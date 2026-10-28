import {
  authorizeSchool,
  isSchoolAuthorizationError,
} from "@/features/schools/authorization";
import type { SchoolPermission } from "@/features/schools/permissions";
import {
  SCHOOL_MEDIA_ALLOWED_TYPES,
  SCHOOL_MEDIA_MAX_BYTES,
  inferImageMimeType,
} from "@/features/schools/media/file";
import type { SchoolMediaKind } from "@/features/schools/media/upload";
import { createServiceSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MEDIA_KINDS = new Set<SchoolMediaKind>([
  "logo",
  "students",
  "guardians",
  "teachers",
]);

const KIND_PERMISSION: Record<SchoolMediaKind, SchoolPermission> = {
  logo: "school.setup.manage",
  students: "student.manage",
  guardians: "student.manage",
  teachers: "teacher.manage",
};

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

type SignBody = {
  school_id?: unknown;
  kind?: unknown;
  file_name?: unknown;
  content_type?: unknown;
  byte_size?: unknown;
};

/**
 * Issue a short-lived signed upload URL for school-media.
 * AuthZ is enforced here with the user session; the signed URL itself is minted
 * with the service role so Storage RLS does not block the sign step.
 * The browser then PUTs bytes straight to Supabase (Next never sees the file).
 */
export async function POST(request: Request) {
  let body: SignBody;
  try {
    body = (await request.json()) as SignBody;
  } catch {
    return Response.json(
      { ok: false, error: "Invalid upload request." },
      { status: 400 },
    );
  }

  const schoolId = String(body.school_id ?? "").trim();
  const kindRaw = String(body.kind ?? "").trim();
  const fileName = String(body.file_name ?? "").trim();
  const declaredType = String(body.content_type ?? "").trim();
  const byteSize = Number(body.byte_size);

  if (!isUuid(schoolId)) {
    return Response.json(
      { ok: false, error: "School is required." },
      { status: 400 },
    );
  }
  if (!MEDIA_KINDS.has(kindRaw as SchoolMediaKind)) {
    return Response.json(
      { ok: false, error: "Unknown media kind." },
      { status: 400 },
    );
  }
  const kind = kindRaw as SchoolMediaKind;

  if (!Number.isFinite(byteSize) || byteSize <= 0) {
    return Response.json(
      { ok: false, error: "Choose an image file." },
      { status: 400 },
    );
  }
  if (byteSize > SCHOOL_MEDIA_MAX_BYTES) {
    return Response.json(
      { ok: false, error: "Image must be 5 MB or smaller." },
      { status: 400 },
    );
  }

  const contentType = inferImageMimeType(fileName, declaredType);
  if (!contentType || !SCHOOL_MEDIA_ALLOWED_TYPES.has(contentType)) {
    return Response.json(
      { ok: false, error: "Use a JPEG, PNG, WebP, or GIF image." },
      { status: 400 },
    );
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

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json(
      { ok: false, error: "Sign in to upload images." },
      { status: 401 },
    );
  }

  try {
    await authorizeSchool(
      supabase,
      user.id,
      schoolId,
      KIND_PERMISSION[kind],
    );
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return Response.json(
        { ok: false, error: error.message },
        { status: 403 },
      );
    }
    throw error;
  }

  let service;
  try {
    service = createServiceSupabaseClient();
  } catch {
    return Response.json(
      {
        ok: false,
        error: "Image uploads are not configured on this server.",
      },
      { status: 500 },
    );
  }

  const { data, error } = await service.storage
    .from("school-media")
    .createSignedUploadUrl(path);

  if (error || !data?.token || !data.path || !data.signedUrl) {
    return Response.json(
      {
        ok: false,
        error: error?.message || "Could not prepare the image upload.",
      },
      { status: 400 },
    );
  }

  const { data: publicData } = service.storage
    .from("school-media")
    .getPublicUrl(data.path);

  if (!publicData.publicUrl) {
    return Response.json(
      { ok: false, error: "Could not resolve the uploaded image URL." },
      { status: 500 },
    );
  }

  return Response.json({
    ok: true,
    path: data.path,
    token: data.token,
    signedUrl: data.signedUrl,
    publicUrl: publicData.publicUrl,
    contentType,
  });
}
