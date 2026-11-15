"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { attemptLogin, LOGIN_ERROR } from "@/lib/auth/login";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { getClientIp, hashIp } from "@/lib/request-info";

export interface LoginState {
  error: string | null;
}

const loginSchema = z.object({
  email: z.string().trim().max(320),
  password: z.string().max(1024),
});

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
  });
  if (!parsed.success || !parsed.data.email || !parsed.data.password) {
    return { error: LOGIN_ERROR };
  }

  const env = getEnv();
  const ipHash = hashIp(getClientIp(await headers()), env.IP_HASH_SALT);
  const prisma = getPrisma();

  const result = await attemptLogin(
    { ...parsed.data, ipHash },
    { adminEmail: env.ADMIN_EMAIL, adminPasswordHash: env.ADMIN_PASSWORD_HASH },
    {
      countSince: (hash, since) =>
        prisma.loginAttempt.count({ where: { ipHash: hash, createdAt: { gte: since } } }),
      record: async (hash) => {
        await prisma.loginAttempt.create({ data: { ipHash: hash } });
      },
    },
  );
  if (!result.ok) return { error: result.error };

  const token = await signSession(env.ADMIN_EMAIL, env.AUTH_SECRET);
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions);
  redirect("/admin");
}

export async function logout(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}
