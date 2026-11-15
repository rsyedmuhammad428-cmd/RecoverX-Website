import "dotenv/config";
import { createHash, randomBytes } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed fake downloads when NODE_ENV=production.");
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

// Relative weight of each hour (Pakistan local time, UTC+5): quiet at night,
// busy in the afternoon and evening.
const HOUR_WEIGHTS = [1, 0.6, 0.4, 0.3, 0.3, 0.4, 0.8, 1.5, 2.5, 3.5, 4, 4.5, 5, 5, 5.5, 6, 6, 5.5, 5, 5.5, 6, 5, 3.5, 2];
const COUNTRIES = ["PK", "PK", "PK", "PK", "IN", "AE", "SA", "US", "GB", "DE", "BD", null];
const VERSIONS = ["1.0.0", "1.0.1"];
const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
  "Mozilla/5.0 (Windows NT 6.1; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Safari/537.36",
];
const BOT_AGENTS = ["Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "curl/8.5.0"];
const REFERRERS = [null, null, "https://www.google.com/", "https://www.facebook.com/", "https://www.youtube.com/"];

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)] as T;
}

function weightedHour(): number {
  const total = HOUR_WEIGHTS.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let h = 0; h < 24; h++) {
    r -= HOUR_WEIGHTS[h] ?? 0;
    if (r <= 0) return h;
  }
  return 23;
}

async function main() {
  const salt = process.env.IP_HASH_SALT ?? "seed-salt";
  const now = Date.now();
  const rows = Array.from({ length: 500 }, (_, i) => {
    // More downloads in recent months: skew the day offset towards now.
    const daysAgo = Math.floor(Math.pow(Math.random(), 1.4) * 360);
    const day = new Date(now - daysAgo * 86_400_000);
    const localHour = weightedHour();
    const utcHour = (localHour - 5 + 24) % 24;
    const createdAt = new Date(
      Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), utcHour, Math.floor(Math.random() * 60)),
    );
    const isBot = i % 40 === 0;
    return {
      createdAt: createdAt.getTime() > now ? new Date(now - 60_000) : createdAt,
      product: "recoverx",
      version: daysAgo < 30 ? "1.0.1" : pick(VERSIONS),
      country: pick(COUNTRIES),
      ipHash: createHash("sha256").update(salt + randomBytes(4).toString("hex")).digest("hex"),
      userAgent: isBot ? pick(BOT_AGENTS) : pick(USER_AGENTS),
      referrer: pick(REFERRERS),
      isBot,
    };
  });

  const existing = await prisma.download.count();
  if (existing > 0) {
    console.error(
      `Refusing to seed: the Download table already has ${existing} rows. Seed data is only for an empty development database.`,
    );
    process.exit(1);
  }
  await prisma.download.createMany({ data: rows });
  console.log(`Seeded ${rows.length} fake downloads (${rows.filter((r) => r.isBot).length} bots).`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
