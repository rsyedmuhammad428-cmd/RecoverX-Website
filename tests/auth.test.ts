import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import {
  attemptLogin,
  LOGIN_ERROR,
  LOGIN_MAX_ATTEMPTS,
  LOGIN_RATE_LIMITED,
  type AttemptStore,
} from "@/lib/auth/login";
import { adminGate } from "@/lib/auth/proxy-check";
import { SESSION_COOKIE, signSession, verifySession } from "@/lib/auth/session";

vi.mock("@/lib/db", () => ({ runSql: async () => [], getPrisma: () => ({}) }));

const SECRET = process.env.AUTH_SECRET!;
const EMAIL = process.env.ADMIN_EMAIL!;
const HASH = process.env.ADMIN_PASSWORD_HASH!;
const PASSWORD = "correct horse battery";

function req(path: string, token?: string) {
  const headers = new Headers();
  if (token) headers.set("cookie", `${SESSION_COOKIE}=${token}`);
  return new NextRequest(`https://recoverx.example${path}`, { headers });
}

describe("proxy gate", () => {
  const config = { secret: SECRET, adminEmail: EMAIL };

  it("redirects unauthenticated admin pages to the login page", async () => {
    const res = await adminGate(req("/admin"), config);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://recoverx.example/admin/login");
  });

  it("returns 401 for unauthenticated admin API calls", async () => {
    const res = await adminGate(req("/api/admin/export/raw"), config);
    expect(res.status).toBe(401);
  });

  it("lets the login page through", async () => {
    const res = await adminGate(req("/admin/login"), config);
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });

  it("accepts a valid session", async () => {
    const token = await signSession(EMAIL, SECRET);
    const res = await adminGate(req("/admin", token), config);
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });

  it("rejects a token signed with another secret", async () => {
    const forged = await signSession(EMAIL, "another-secret-that-is-long-enough-123456");
    const res = await adminGate(req("/admin", forged), config);
    expect(res.status).toBe(307);
  });

  it("rejects a token for another email", async () => {
    const token = await signSession("someone@else.com", SECRET);
    expect(await verifySession(token, SECRET, EMAIL)).toBeNull();
  });
});

describe("admin export routes", () => {
  it.each(["raw", "summary"])("reject unauthenticated %s export with 401", async (kind) => {
    const mod =
      kind === "raw"
        ? await import("@/app/api/admin/export/raw/route")
        : await import("@/app/api/admin/export/summary/route");
    const res = await mod.GET(new Request(`https://recoverx.example/api/admin/export/${kind}`));
    expect(res.status).toBe(401);
  });

  it("serves the CSV with a valid session", async () => {
    const token = await signSession(EMAIL, SECRET);
    const { GET } = await import("@/app/api/admin/export/summary/route");
    const res = await GET(
      new Request("https://recoverx.example/api/admin/export/summary", {
        headers: { cookie: `${SESSION_COOKIE}=${token}` },
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    expect(res.headers.get("content-disposition")).toMatch(/recoverx-monthly-summary-\d{4}-\d{2}\.csv/);
  });
});

describe("login", () => {
  function memoryStore(): AttemptStore & { count: number } {
    const times: Date[] = [];
    return {
      get count() {
        return times.length;
      },
      async countSince(_ip, since) {
        return times.filter((t) => t >= since).length;
      },
      async record() {
        times.push(new Date());
      },
    };
  }
  const config = { adminEmail: EMAIL, adminPasswordHash: HASH };

  it("accepts the right email and password", async () => {
    const result = await attemptLogin({ email: EMAIL, password: PASSWORD, ipHash: "a" }, config, memoryStore());
    expect(result).toEqual({ ok: true });
  });

  it("returns the same error for a wrong email and a wrong password", async () => {
    const wrongEmail = await attemptLogin(
      { email: "nobody@example.com", password: PASSWORD, ipHash: "a" },
      config,
      memoryStore(),
    );
    const wrongPassword = await attemptLogin(
      { email: EMAIL, password: "wrong password", ipHash: "a" },
      config,
      memoryStore(),
    );
    expect(wrongEmail).toEqual({ ok: false, error: LOGIN_ERROR });
    expect(wrongPassword).toEqual(wrongEmail);
  });

  it(`blocks after ${LOGIN_MAX_ATTEMPTS} failed attempts, even with the right password`, async () => {
    const store = memoryStore();
    for (let i = 0; i < LOGIN_MAX_ATTEMPTS; i++) {
      await attemptLogin({ email: EMAIL, password: "nope", ipHash: "a" }, config, store);
    }
    const blocked = await attemptLogin({ email: EMAIL, password: PASSWORD, ipHash: "a" }, config, store);
    expect(blocked).toEqual({ ok: false, error: LOGIN_RATE_LIMITED });
  });

  it("lets attempts through again after the 15 minute window", async () => {
    const store = memoryStore();
    for (let i = 0; i < LOGIN_MAX_ATTEMPTS; i++) {
      await attemptLogin({ email: EMAIL, password: "nope", ipHash: "a" }, config, store);
    }
    const later = new Date(Date.now() + 16 * 60 * 1000);
    const result = await attemptLogin({ email: EMAIL, password: PASSWORD, ipHash: "a" }, config, store, later);
    expect(result).toEqual({ ok: true });
  });
});
