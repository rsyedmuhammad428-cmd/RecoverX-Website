import { describe, expect, it } from "vitest";
import { cleanUrl, describeDatabaseEnv, resolveDatabaseUrl } from "@/lib/database-url";
import { getEnv, hostedProblems, resetEnvCache } from "@/lib/env";

describe("database url resolution", () => {
  it("skips a Prisma Accelerate URL and uses the plain postgres URL", () => {
    const env = {
      DATABASE_URL: "prisma+postgres://accelerate.prisma-data.net/?api_key=secret",
      POSTGRES_URL: "postgres://u:p@db.prisma.io:5432/postgres?sslmode=require",
    };
    expect(resolveDatabaseUrl("runtime", env)).toBe(env.POSTGRES_URL);
  });

  it("finds a postgres URL under a prefixed name", () => {
    const env = { DATABASE_POSTGRES_URL: "postgresql://u:p@host/db", DATABASE_PRISMA_DATABASE_URL: "prisma+postgres://x" };
    expect(resolveDatabaseUrl("runtime", env)).toBe("postgresql://u:p@host/db");
  });

  it("prefers the unpooled URL for migrations and the pooled one at runtime", () => {
    const env = {
      DATABASE_URL: "postgres://u:p@pooler.neon.tech/db",
      DATABASE_URL_UNPOOLED: "postgres://u:p@direct.neon.tech/db",
    };
    expect(resolveDatabaseUrl("runtime", env)).toContain("pooler");
    expect(resolveDatabaseUrl("migrate", env)).toContain("direct");
  });

  it("strips quotes pasted around the value", () => {
    expect(cleanUrl(' "postgres://u:p@h/db" ')).toBe("postgres://u:p@h/db");
  });

  it("describes variables without leaking credentials", () => {
    const text = describeDatabaseEnv({ DATABASE_URL: "prisma+postgres://host/?api_key=topsecret" });
    expect(text).toContain("DATABASE_URL = prisma+postgres://");
    expect(text).not.toContain("topsecret");
  });
});

describe("hosted safety checks", () => {
  it("flags localhost databases and placeholder values", () => {
    resetEnvCache();
    const env = getEnv();
    const problems = hostedProblems({
      ...env,
      DATABASE_URL: "postgresql://a:b@localhost:5432/x",
      AUTH_SECRET: "generate-with-openssl-rand-base64-32",
      IP_HASH_SALT: "generate-with-openssl-rand-hex-32",
      RECOVERX_INSTALLER_URL: "https://example.com/path/to/RecoverX-Setup.exe",
    });
    expect(problems).toHaveLength(4);
  });

  it("passes real hosted values", () => {
    resetEnvCache();
    expect(
      hostedProblems({
        ...getEnv(),
        DATABASE_URL: "postgres://u:p@db.neon.tech/db",
        RECOVERX_INSTALLER_URL: "https://github.com/owner/repo/releases/download/v1/Setup.exe",
      }),
    ).toEqual([]);
  });
});

describe("admin password hash pasting", () => {
  const hash = "$2b$12$O1dT/jzRu8P8Qs5EaVrao.uxzMehfu/Gd3h7MQ8S32EY86iJaMzVe";

  it.each([
    ["plain", hash],
    ["escaped like a local .env", hash.replaceAll("$", "\$")],
    ["in double quotes", `"${hash}"`],
    ["in single quotes", `'${hash}'`],
    ["with the NAME= prefix", `ADMIN_PASSWORD_HASH=${hash}`],
    ["with spaces around it", `  ${hash}  `],
  ])("accepts a hash pasted %s", async (_label, value) => {
    const { normalizeHash } = await import("@/lib/env");
    expect(normalizeHash(value)).toBe(hash);
  });

  it.each([
    ["plain", "2026-12-01"],
    ["in double quotes", '"2026-12-01"'],
    ["in single quotes", "'2026-12-01'"],
    ["with the NAME= prefix", "RECOVERX_RELEASE_DATE=2026-12-01"],
    ["with the NAME= prefix and quotes", 'RECOVERX_RELEASE_DATE="2026-12-01"'],
    ["with spaces around it", "  2026-12-01 "],
  ])("accepts a release setting pasted %s", async (_label, value) => {
    const { normalizeSetting } = await import("@/lib/env");
    expect(normalizeSetting("RECOVERX_RELEASE_DATE", value)).toBe("2026-12-01");
  });

  it("names the received value when a release setting is invalid", async () => {
    const { getEnv, resetEnvCache } = await import("@/lib/env");
    const saved = process.env.RECOVERX_RELEASE_DATE;
    process.env.RECOVERX_RELEASE_DATE = "12/1/2026";
    resetEnvCache();
    try {
      expect(() => getEnv()).toThrow(/RECOVERX_RELEASE_DATE must be YYYY-MM-DD \(received "12\/1\/2026"\)/);
    } finally {
      if (saved === undefined) delete process.env.RECOVERX_RELEASE_DATE;
      else process.env.RECOVERX_RELEASE_DATE = saved;
      resetEnvCache();
    }
  });

  it("describes a broken hash without printing it", async () => {
    const { describeHash } = await import("@/lib/env");
    const text = describeHash(hash.slice(0, 30));
    expect(text).toContain("length 30");
    expect(text).not.toContain("O1dT");
  });
});
