import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";

/** Re-checks the session inside admin pages; the proxy alone is not enough. */
export async function requireAdmin(): Promise<string> {
  const env = getEnv();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const email = await verifySession(token, env.AUTH_SECRET, env.ADMIN_EMAIL);
  if (!email) redirect("/admin/login");
  return email;
}

/** Session check for admin route handlers. Returns null when unauthenticated. */
export async function adminFromRequest(request: Request): Promise<string | null> {
  const env = getEnv();
  const cookie = request.headers.get("cookie") ?? "";
  const token = cookie
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
  return verifySession(token ? decodeURIComponent(token) : undefined, env.AUTH_SECRET, env.ADMIN_EMAIL);
}
