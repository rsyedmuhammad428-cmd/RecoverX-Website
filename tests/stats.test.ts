import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  exportDownloads,
  fillMonths,
  getHeatmap,
  getHourly,
  getKpis,
  getMonthlySeries,
  listDownloads,
} from "@/lib/stats";
import { createTestDb } from "./pg";

const TZ = "Asia/Karachi"; // UTC+5, no daylight saving
const NOW = new Date("2026-04-15T10:00:00Z");

let t: Awaited<ReturnType<typeof createTestDb>>;

beforeAll(async () => {
  t = await createTestDb();
});
afterAll(async () => {
  await t.db.close();
});
beforeEach(async () => {
  await t.clear();
});

describe("monthly series", () => {
  it("zero-fills missing months and always covers the last 12 months", async () => {
    await t.insert({ createdAt: "2026-01-10T12:00:00Z" });
    await t.insert({ createdAt: "2026-04-02T12:00:00Z" });
    await t.insert({ createdAt: "2026-04-03T12:00:00Z" });
    const series = await getMonthlySeries(t.sql, TZ, NOW);
    expect(series).toHaveLength(12);
    expect(series[0]?.month).toBe("2025-05");
    expect(series.at(-1)).toEqual({ month: "2026-04", downloads: 2, uniqueIps: 2 });
    expect(series.find((p) => p.month === "2026-02")).toEqual({ month: "2026-02", downloads: 0, uniqueIps: 0 });
    expect(series.find((p) => p.month === "2026-03")?.downloads).toBe(0);
  });

  it("extends back to the first month with data when older than 12 months", async () => {
    await t.insert({ createdAt: "2024-12-20T12:00:00Z" });
    const series = await getMonthlySeries(t.sql, TZ, NOW);
    expect(series[0]?.month).toBe("2024-12");
    expect(series.at(-1)?.month).toBe("2026-04");
    expect(series).toHaveLength(17);
  });

  it("assigns a download to the month in the admin time zone", async () => {
    // 31 March 21:00 UTC is 1 April 02:00 in Karachi.
    await t.insert({ createdAt: "2026-03-31T21:00:00Z" });
    const series = await getMonthlySeries(t.sql, TZ, NOW);
    expect(series.find((p) => p.month === "2026-04")?.downloads).toBe(1);
    expect(series.find((p) => p.month === "2026-03")?.downloads).toBe(0);
  });

  it("counts unique IP hashes per month", async () => {
    await t.insert({ createdAt: "2026-04-01T12:00:00Z", ipHash: "same" });
    await t.insert({ createdAt: "2026-04-05T12:00:00Z", ipHash: "same" });
    await t.insert({ createdAt: "2026-04-06T12:00:00Z", ipHash: "other" });
    const april = (await getMonthlySeries(t.sql, TZ, NOW)).at(-1);
    expect(april).toEqual({ month: "2026-04", downloads: 3, uniqueIps: 2 });
  });

  it("fillMonths crosses year boundaries", () => {
    const filled = fillMonths([{ month: "2026-01", downloads: 4, uniqueIps: 3 }], "2025-11", "2026-02");
    expect(filled.map((p) => p.month)).toEqual(["2025-11", "2025-12", "2026-01", "2026-02"]);
    expect(filled.map((p) => p.downloads)).toEqual([0, 0, 4, 0]);
  });
});

describe("time of day", () => {
  it("buckets hours in the admin time zone", async () => {
    // 20:30 UTC on Tuesday 10 March = 01:30 on Wednesday 11 March in Karachi.
    await t.insert({ createdAt: "2026-03-10T20:30:00Z" });
    const hourly = await getHourly(t.sql, TZ);
    expect(hourly).toHaveLength(24);
    expect(hourly[1]?.downloads).toBe(1);
    expect(hourly[20]?.downloads).toBe(0);

    const heat = await getHeatmap(t.sql, TZ);
    expect(heat).toHaveLength(7 * 24);
    expect(heat.find((c) => c.downloads > 0)).toEqual({ weekday: 3, hour: 1, downloads: 1 });
  });

  it("gives a different bucket in UTC", async () => {
    await t.insert({ createdAt: "2026-03-10T20:30:00Z" });
    const hourly = await getHourly(t.sql, "UTC");
    expect(hourly[20]?.downloads).toBe(1);
  });
});

describe("kpis", () => {
  it("computes total, this month, today and change in the admin time zone", async () => {
    await t.insert({ createdAt: "2026-03-05T12:00:00Z" });
    await t.insert({ createdAt: "2026-03-06T12:00:00Z" });
    await t.insert({ createdAt: "2026-04-01T12:00:00Z" });
    await t.insert({ createdAt: "2026-04-14T20:00:00Z" }); // 15 April 01:00 Karachi
    await t.insert({ createdAt: "2026-04-15T09:00:00Z" });
    const k = await getKpis(t.sql, TZ, NOW);
    expect(k).toEqual({ total: 5, thisMonth: 3, previousMonth: 2, today: 2, changePct: 50 });
  });

  it("returns null change when the previous month had no downloads", async () => {
    await t.insert({ createdAt: "2026-04-10T12:00:00Z" });
    expect((await getKpis(t.sql, TZ, NOW)).changePct).toBeNull();
  });
});

describe("bots", () => {
  it("are excluded from every statistic, list and export", async () => {
    await t.insert({ createdAt: "2026-04-10T12:00:00Z" });
    await t.insert({ createdAt: "2026-04-10T13:00:00Z", isBot: true, userAgent: "curl/8.5.0" });
    await t.insert({ createdAt: "2026-04-10T14:00:00Z", isBot: true, userAgent: "Googlebot" });

    expect((await getKpis(t.sql, TZ, NOW)).total).toBe(1);
    expect((await getMonthlySeries(t.sql, TZ, NOW)).at(-1)?.downloads).toBe(1);
    expect((await getHourly(t.sql, TZ)).reduce((s, h) => s + h.downloads, 0)).toBe(1);
    expect((await getHeatmap(t.sql, TZ)).reduce((s, c) => s + c.downloads, 0)).toBe(1);
    expect((await listDownloads(t.sql, TZ, {}, 1, 25)).total).toBe(1);
    expect(await exportDownloads(t.sql, TZ, {})).toHaveLength(1);
  });
});

describe("table filters and pagination", () => {
  it("filters by date range in the admin time zone, version and country", async () => {
    await t.insert({ createdAt: "2026-04-09T19:30:00Z", version: "1.0.0", country: "PK" }); // 10 Apr 00:30 PKT
    await t.insert({ createdAt: "2026-04-10T18:59:00Z", version: "1.0.1", country: "PK" }); // 10 Apr 23:59 PKT
    await t.insert({ createdAt: "2026-04-10T19:01:00Z", version: "1.0.1", country: "US" }); // 11 Apr 00:01 PKT

    const day = await listDownloads(t.sql, TZ, { from: "2026-04-10", to: "2026-04-10" }, 1, 25);
    expect(day.total).toBe(2);

    const version = await listDownloads(t.sql, TZ, { version: "1.0.1" }, 1, 25);
    expect(version.total).toBe(2);

    const country = await exportDownloads(t.sql, TZ, { country: "US" });
    expect(country).toHaveLength(1);
  });

  it("paginates newest first", async () => {
    for (let d = 1; d <= 30; d++) {
      await t.insert({ createdAt: `2026-04-${String(Math.min(d, 28)).padStart(2, "0")}T0${d % 10}:00:00Z` });
    }
    const first = await listDownloads(t.sql, TZ, {}, 1, 25);
    const second = await listDownloads(t.sql, TZ, {}, 2, 25);
    expect(first.total).toBe(30);
    expect(first.rows).toHaveLength(25);
    expect(second.rows).toHaveLength(5);
    expect(first.rows[0]!.createdAt.getTime()).toBeGreaterThanOrEqual(first.rows[1]!.createdAt.getTime());
    expect(first.rows[0]!.createdAt).toBeInstanceOf(Date);
  });
});
