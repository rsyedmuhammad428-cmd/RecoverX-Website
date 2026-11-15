import type { NextRequest } from "next/server";
import { adminGate } from "@/lib/auth/proxy-check";
import { getEnv } from "@/lib/env";

export async function proxy(request: NextRequest) {
  const env = getEnv();
  return adminGate(request, { secret: env.AUTH_SECRET, adminEmail: env.ADMIN_EMAIL });
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
