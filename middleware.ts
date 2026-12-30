import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

// Run auth session middleware only on /admin routes so public portfolio pages
// and /api/track load immediately without a blocking Supabase Auth round-trip.
export const config = {
  matcher: ["/admin/:path*"],
};
