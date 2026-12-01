import { z } from "zod";
import { cleanUrl, describeDatabaseEnv, resolveDatabaseUrl } from "@/lib/database-url";

const timeZones = new Set(Intl.supportedValuesOf("timeZone"));
timeZones.add("UTC");

const optionalString = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined));

export const envSchema = z.object({
  DATABASE_URL: z
    .string({ error: "DATABASE_URL is missing: no postgres:// connection string was found" })
    .regex(/^postgres(ql)?:\/\/.+/i, "DATABASE_URL must be a postgres:// or postgresql:// URL"),
  RECOVERX_INSTALLER_URL: z.string().url("RECOVERX_INSTALLER_URL must be a full https URL"),
  RECOVERX_VERSION: z.string().trim().min(1, "RECOVERX_VERSION is required, e.g. 1.0.1"),
  RECOVERX_RELEASE_DATE: optionalString.pipe(
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "RECOVERX_RELEASE_DATE must be YYYY-MM-DD")
      .optional(),
  ),
  RECOVERX_INSTALLER_SHA256: optionalString.pipe(
    z
      .string()
      .regex(/^[a-fA-F0-9]{64}$/, "RECOVERX_INSTALLER_SHA256 must be 64 hex characters")
      .optional(),
  ),
  IP_HASH_SALT: z.string().min(16, "IP_HASH_SALT must be at least 16 characters"),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  ADMIN_EMAIL: z.string().email("ADMIN_EMAIL must be an email address"),
  ADMIN_PASSWORD_HASH: z
    .string()
    .regex(/^\$2[aby]\$\d{2}\$.{53}$/, "ADMIN_PASSWORD_HASH must be a bcrypt hash (run npm run hash-password)"),
  ADMIN_TIMEZONE: z
    .string()
    .default("Asia/Karachi")
    .refine((tz) => timeZones.has(tz), "ADMIN_TIMEZONE must be an IANA time zone, e.g. Asia/Karachi"),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

/**
 * Undoes common paste mistakes: surrounding quotes, the `\$` escaping used in
 * local .env files, and the "NAME=" prefix pasted into the value box.
 */
export function normalizeHash(raw: string | undefined): string | undefined {
  const cleaned = cleanUrl(raw);
  if (!cleaned) return undefined;
  return cleaned
    .replace(/^ADMIN_PASSWORD_HASH\s*=\s*/, "")
    .replace(/^["']|["']$/g, "")
    .replace(/\\\$/g, "$")
    .trim();
}

/** Release settings: public values, so error messages may show what was received. */
export const RELEASE_KEYS = [
  "RECOVERX_INSTALLER_URL",
  "RECOVERX_VERSION",
  "RECOVERX_RELEASE_DATE",
  "RECOVERX_INSTALLER_SHA256",
] as const;

/**
 * Undoes the same paste mistakes for a release setting: surrounding quotes,
 * spaces, and the "NAME=" prefix pasted into the Vercel value box.
 */
export function normalizeSetting(name: string, raw: string | undefined): string | undefined {
  let v = cleanUrl(raw);
  if (!v) return undefined;
  const prefix = new RegExp(`^${name}\\s*=\\s*`);
  if (prefix.test(v)) v = cleanUrl(v.replace(prefix, ""));
  return v;
}

/** Shape of the hash without revealing it, for error messages. */
export function describeHash(raw: string | undefined): string {
  if (!raw) return "it is empty or missing";
  const v = normalizeHash(raw) ?? "";
  const hints = [`length ${v.length} (a bcrypt hash is 60)`];
  if (!v.startsWith("$2")) hints.push(`starts with "${v.slice(0, 3)}" instead of "$2b"`);
  if (/\s/.test(v)) hints.push("contains spaces or line breaks");
  return hints.join(", ");
}

/** Problems that are fine on a developer machine but must never reach Vercel. */
export function hostedProblems(env: Env): string[] {
  const problems: string[] = [];
  const dbHost = new URL(env.DATABASE_URL).hostname;
  if (["localhost", "127.0.0.1", "::1", "[::1]"].includes(dbHost)) {
    problems.push("DATABASE_URL points to localhost. Connect a hosted database in Vercel (Storage tab).");
  }
  if (env.IP_HASH_SALT.startsWith("generate-with")) {
    problems.push("IP_HASH_SALT is still the placeholder from .env.example. Use a random value.");
  }
  if (env.AUTH_SECRET.startsWith("generate-with")) {
    problems.push("AUTH_SECRET is still the placeholder from .env.example. Use a random value.");
  }
  if (new URL(env.RECOVERX_INSTALLER_URL).hostname.endsWith("example.com")) {
    problems.push("RECOVERX_INSTALLER_URL is still the example.com placeholder.");
  }
  return problems;
}

/** Validates process.env once and fails fast with a readable message. */
export function getEnv(): Env {
  if (cached) return cached;
  const release = Object.fromEntries(RELEASE_KEYS.map((k) => [k, normalizeSetting(k, process.env[k])]));
  const parsed = envSchema.safeParse({
    ...process.env,
    ...release,
    DATABASE_URL: resolveDatabaseUrl("runtime") ?? cleanUrl(process.env.DATABASE_URL),
    ADMIN_PASSWORD_HASH: normalizeHash(process.env.ADMIN_PASSWORD_HASH),
  });
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => {
      const key = String(i.path[0]);
      if (key === "ADMIN_PASSWORD_HASH")
        return `  - ADMIN_PASSWORD_HASH: not a bcrypt hash: ${describeHash(process.env.ADMIN_PASSWORD_HASH)}. Paste the plain $2b$12$… value from npm run hash-password.`;
      if ((RELEASE_KEYS as readonly string[]).includes(key))
        return `  - ${key}: ${i.message} (received ${JSON.stringify(process.env[key] ?? "")})`;
      return `  - ${i.path.join(".")}: ${i.message}`;
    });
    const dbHint = parsed.error.issues.some((i) => i.path[0] === "DATABASE_URL")
      ? `\nDatabase variables present (scheme only):\n${describeDatabaseEnv()}`
      : "";
    throw new Error(`Invalid environment variables:\n${lines.join("\n")}${dbHint}\nSee .env.example.`);
  }
  if (process.env.VERCEL) {
    const problems = hostedProblems(parsed.data);
    if (problems.length) {
      throw new Error(`Unsafe environment variables on Vercel:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    }
  }
  cached = parsed.data;
  return cached;
}

/** Test helper: forget the cached env so a test can change process.env. */
export function resetEnvCache(): void {
  cached = undefined;
}
