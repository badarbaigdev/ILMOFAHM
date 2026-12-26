import { isSchoolAuthorizationError } from "@/features/schools/authorization";
import {
  loadStudentSearchDetail,
  requireStudentSearchAccess,
  searchSchoolStudentsForHeader,
} from "@/features/schools/students/student-search.server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function GET(request: Request) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({ ok: false, error: "Sign in required." }, { status: 401 });
  }

  const url = new URL(request.url);
  const schoolId = url.searchParams.get("school_id")?.trim() ?? "";
  const studentId = url.searchParams.get("student_id")?.trim() ?? "";
  const q = url.searchParams.get("q")?.trim() ?? "";

  if (!isUuid(schoolId)) {
    return Response.json({ ok: false, error: "School is required." }, { status: 400 });
  }

  try {
    await requireStudentSearchAccess(supabase, user.id, schoolId);
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return Response.json({ ok: false, error: error.message }, { status: 403 });
    }
    return Response.json({ ok: false, error: "Could not verify access." }, { status: 403 });
  }

  if (studentId) {
    if (!isUuid(studentId)) {
      return Response.json({ ok: false, error: "Invalid student." }, { status: 400 });
    }
    try {
      const detail = await loadStudentSearchDetail(supabase, user.id, schoolId, studentId);
      return Response.json({ ok: true, detail });
    } catch (error) {
      if (isSchoolAuthorizationError(error)) {
        return Response.json({ ok: false, error: error.message }, { status: 403 });
      }
      const message = error instanceof Error ? error.message : "Could not load student.";
      const status = message === "Student not found." ? 404 : 500;
      return Response.json({ ok: false, error: message }, { status });
    }
  }

  if (q.length < 2) {
    return Response.json({ ok: true, results: [] });
  }

  try {
    const results = await searchSchoolStudentsForHeader(supabase, schoolId, q);
    return Response.json({ ok: true, results });
  } catch {
    return Response.json({ ok: false, error: "Could not search students." }, { status: 500 });
  }
}
