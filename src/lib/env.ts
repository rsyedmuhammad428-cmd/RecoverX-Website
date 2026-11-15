import { z } from "zod";

const timeZones = new Set(Intl.supportedValuesOf("timeZone"));
timeZones.add("UTC");

const optionalString = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined));

export const envSchema = z.object({
  DATABASE_URL: z.string().url("DATABASE_URL must be a postgresql:// URL"),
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

/** Validates process.env once and fails fast with a readable message. */
export function getEnv(): Env {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid environment variables:\n${lines.join("\n")}\nSee .env.example.`);
  }
  cached = parsed.data;
  return cached;
}

/** Test helper: forget the cached env so a test can change process.env. */
export function resetEnvCache(): void {
  cached = undefined;
}
