import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/session";

export interface ProxyAuthConfig {
  secret: string;
  adminEmail: string;
}

/** Optimistic gate for /admin/** and /api/admin/**. Pages and handlers re-check. */
export async function adminGate(
  request: NextRequest,
  config: ProxyAuthConfig,
): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const email = await verifySession(token, config.secret, config.adminEmail);
  if (email) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/admin/login", request.url));
}
