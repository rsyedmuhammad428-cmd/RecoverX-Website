import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getEnv } from "@/lib/env";
import type { SqlRunner } from "@/lib/stats";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export function getPrisma(): PrismaClient {
  if (!globalForPrisma.prisma) {
    const adapter = new PrismaPg({ connectionString: getEnv().DATABASE_URL });
    globalForPrisma.prisma = new PrismaClient({ adapter });
  }
  return globalForPrisma.prisma;
}

/** Parameterised raw SQL ($1, $2, ...) for the statistics queries. */
export const runSql: SqlRunner = <T,>(text: string, params: unknown[]) =>
  getPrisma().$queryRawUnsafe<T[]>(text, ...params);
