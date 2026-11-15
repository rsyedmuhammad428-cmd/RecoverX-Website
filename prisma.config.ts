import "dotenv/config";
import { defineConfig } from "prisma/config";
import { describeDatabaseEnv, resolveDatabaseUrl } from "./src/lib/database-url";

// Migrations prefer a direct (non-pooled) connection. The resolver accepts the
// variable names that Vercel database integrations create.
const url = resolveDatabaseUrl("migrate");

if (!url && (process.env.VERCEL || process.argv.some((a) => a === "migrate" || a === "seed"))) {
  console.warn(
    "No postgres:// connection string found. Database variables present (scheme only):\n" +
      describeDatabaseEnv() +
      "\nConnect a database in Vercel (Storage tab) so DATABASE_URL holds a postgres:// URL.",
  );
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url,
  },
});
