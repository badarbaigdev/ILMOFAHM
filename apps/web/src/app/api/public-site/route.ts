import { NextResponse } from "next/server";

import { loadPublicSitePayload } from "@/features/marketing/public-site/load-payload";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const payload = await loadPublicSitePayload(supabase);
    if (!payload) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Could not load public site content." },
      { status: 500 },
    );
  }
}
