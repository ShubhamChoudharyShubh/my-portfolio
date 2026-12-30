import { NextResponse, type NextRequest } from "next/server";
import { createPublicSupabaseClient } from "@/lib/supabase/server";

function resolveCountryName(request: NextRequest): { code: string; name: string } {
  const rawCode =
    request.headers.get("x-vercel-ip-country") ||
    request.headers.get("cf-ipcountry") ||
    request.headers.get("x-country-code") ||
    request.headers.get("x-geo-country") ||
    "";

  const code = rawCode.trim().toUpperCase();
  if (!code || code === "XX" || code === "T1" || code.length !== 2) {
    return { code: "UN", name: "Unknown" };
  }

  try {
    const display = new Intl.DisplayNames(["en"], { type: "region" });
    const fullName = display.of(code);
    return { code, name: fullName || code };
  } catch {
    return { code, name: code };
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createPublicSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ ok: false, reason: "supabase_not_configured" });
    }

    const body = (await request.json().catch(() => null)) as {
      path?: unknown;
      referrer?: unknown;
      visitor_id?: unknown;
      session_id?: unknown;
    } | null;

    const rawPath = typeof body?.path === "string" ? body.path.trim() : "/";
    const path = rawPath.startsWith("/") ? rawPath.slice(0, 200) : "/";
    if (path.startsWith("/admin") || path.startsWith("/api")) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const referrer =
      typeof body?.referrer === "string" && body.referrer.trim()
        ? body.referrer.trim().slice(0, 300)
        : null;
    const visitor_id =
      typeof body?.visitor_id === "string" && body.visitor_id.trim()
        ? body.visitor_id.trim().slice(0, 100)
        : "anon";
    const session_id =
      typeof body?.session_id === "string" && body.session_id.trim()
        ? body.session_id.trim().slice(0, 100)
        : "session";

    const { code, name } = resolveCountryName(request);
    const user_agent = (request.headers.get("user-agent") || "").slice(0, 300) || null;

    const { error } = await supabase.from("page_views").insert({
      path,
      referrer,
      country_code: code,
      country: name,
      visitor_id,
      session_id,
      user_agent,
    });

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Track failed" },
      { status: 500 },
    );
  }
}
