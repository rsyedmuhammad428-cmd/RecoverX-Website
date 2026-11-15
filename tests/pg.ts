import { PGlite } from "@electric-sql/pglite";
import type { SqlRunner } from "@/lib/stats";

/** An in-process Postgres with the same Download table Prisma creates. */
export async function createTestDb() {
  const db = new PGlite();
  await db.exec(`
    CREATE TABLE "Download" (
      "id" TEXT PRIMARY KEY,
      "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
      "product" TEXT NOT NULL DEFAULT 'recoverx',
      "version" TEXT NOT NULL,
      "country" TEXT,
      "ipHash" TEXT NOT NULL,
      "userAgent" TEXT,
      "referrer" TEXT,
      "isBot" BOOLEAN NOT NULL DEFAULT false
    );
  `);
  let seq = 0;
  const sql: SqlRunner = async <T,>(text: string, params: unknown[]) => {
    const result = await db.query<T>(text, params);
    return result.rows;
  };
  async function insert(row: {
    createdAt: string;
    version?: string;
    country?: string | null;
    ipHash?: string;
    isBot?: boolean;
    userAgent?: string;
  }) {
    seq += 1;
    await db.query(
      `INSERT INTO "Download" ("id","createdAt","version","country","ipHash","isBot","userAgent")
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [
        `row${String(seq).padStart(5, "0")}`,
        row.createdAt,
        row.version ?? "1.0.1",
        row.country ?? null,
        row.ipHash ?? `hash${seq}`,
        row.isBot ?? false,
        row.userAgent ?? "Mozilla/5.0",
      ],
    );
  }
  async function clear() {
    await db.exec(`DELETE FROM "Download"`);
  }
  return { db, sql, insert, clear };
}
