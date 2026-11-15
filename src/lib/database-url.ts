/**
 * Finds a usable PostgreSQL connection string among the variables that
 * Vercel database integrations create (names depend on the integration and
 * the chosen prefix). Only plain postgres:// or postgresql:// URLs are used;
 * Prisma Accelerate URLs (prisma+postgres://) are skipped.
 *
 * No imports, so prisma.config.ts can use it too.
 */

type Env = Record<string, string | undefined>;

const RUNTIME_ORDER = [
  "DATABASE_URL",
  "POSTGRES_URL",
  "DATABASE_POSTGRES_URL",
  "DATABASE_URL_UNPOOLED",
  "POSTGRES_URL_NON_POOLING",
];

const MIGRATE_ORDER = [
  "DATABASE_URL_UNPOOLED",
  "POSTGRES_URL_NON_POOLING",
  "DATABASE_URL",
  "POSTGRES_URL",
  "DATABASE_POSTGRES_URL",
];

const PG_SCHEME = /^postgres(ql)?:\/\//i;

export function cleanUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  let v = value.trim();
  if (v.length >= 2 && (v[0] === '"' || v[0] === "'") && v[v.length - 1] === v[0]) {
    v = v.slice(1, -1).trim();
  }
  return v || undefined;
}

export function isPostgresUrl(value: string | undefined): value is string {
  return !!value && PG_SCHEME.test(value);
}

/**
 * `runtime` prefers the pooled URL (serverless functions), `migrate` prefers
 * the direct URL (prisma migrate). Falls back to any *_URL variable holding a
 * postgres URL.
 */
export function resolveDatabaseUrl(kind: "runtime" | "migrate", env: Env = process.env): string | undefined {
  const order = kind === "migrate" ? MIGRATE_ORDER : RUNTIME_ORDER;
  for (const name of order) {
    const value = cleanUrl(env[name]);
    if (isPostgresUrl(value)) return value;
  }
  for (const name of Object.keys(env).sort()) {
    if (!/URL/.test(name)) continue;
    const value = cleanUrl(env[name]);
    if (isPostgresUrl(value)) return value;
  }
  return undefined;
}

/** Variable names and URL schemes only (never credentials), for error messages. */
export function describeDatabaseEnv(env: Env = process.env): string {
  const rows = Object.keys(env)
    .filter((name) => /(DATABASE|POSTGRES|PRISMA|STORAGE)/.test(name) && /URL/.test(name))
    .sort()
    .map((name) => {
      const value = cleanUrl(env[name]) ?? "";
      const scheme = /^[a-z0-9+.-]+:\/\//i.exec(value)?.[0] ?? (value ? "(not a URL)" : "(empty)");
      return `  ${name} = ${scheme}…`;
    });
  return rows.length ? rows.join("\n") : "  (no database variables found)";
}
