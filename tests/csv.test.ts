import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  BOM,
  csvFilename,
  escapeCell,
  formatInZone,
  monthlySummaryCsv,
  rawDownloadsCsv,
  toCsv,
} from "@/lib/csv";
import { getKpis, getMonthlySeries } from "@/lib/stats";
import { createTestDb } from "./pg";

describe("csv", () => {
  it("starts with a UTF-8 BOM and uses CRLF line endings", () => {
    const out = toCsv(["a", "b"], [[1, "x"]]);
    expect(out.startsWith(BOM)).toBe(true);
    expect(out).toBe(`${BOM}a,b\r\n1,x\r\n`);
  });

  it("quotes commas, quotes and newlines and doubles quotes", () => {
    expect(escapeCell("a,b")).toBe('"a,b"');
    expect(escapeCell('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCell("line1\nline2")).toBe('"line1\nline2"');
    expect(escapeCell("plain")).toBe("plain");
    expect(escapeCell(null)).toBe("");
  });

  it.each(["=HYPERLINK(\"http://evil\")", "+1+1", "-2+3", "@SUM(A1)"])(
    "neutralises formula injection in %j",
    (value) => {
      expect(escapeCell(value).replace(/^"/, "").startsWith("'")).toBe(true);
    },
  );

  it("keeps the formula prefix inside quotes when quoting is needed", () => {
    expect(escapeCell("=1,2")).toBe(`"'=1,2"`);
  });

  it("does not prefix numbers", () => {
    expect(escapeCell(-5)).toBe("-5");
  });

  it("writes ISO UTC and admin time zone timestamps", () => {
    const csv = rawDownloadsCsv(
      [
        {
          id: "r1",
          createdAt: new Date("2026-03-10T20:30:00Z"),
          version: "1.0.1",
          country: "PK",
          userAgent: "=cmd|' /C calc'!A0",
          referrer: null,
        },
      ],
      "Asia/Karachi",
    );
    const lines = csv.replace(BOM, "").trim().split("\r\n");
    expect(lines[0]).toBe("id,created_at_utc,created_at_Asia/Karachi,version,country,user_agent,referrer");
    expect(lines[1]).toBe("r1,2026-03-10T20:30:00.000Z,2026-03-11 01:30:00,1.0.1,PK,'=cmd|' /C calc'!A0,");
  });

  it("formats times in a zone", () => {
    expect(formatInZone(new Date("2026-01-01T00:00:00Z"), "Asia/Karachi")).toBe("2026-01-01 05:00:00");
  });

  it("names files by month", () => {
    expect(csvFilename("downloads", "2026-11")).toBe("recoverx-downloads-2026-11.csv");
    expect(csvFilename("monthly-summary", "2026-11")).toBe("recoverx-monthly-summary-2026-11.csv");
  });
});

describe("monthly summary csv equals dashboard numbers", () => {
  let t: Awaited<ReturnType<typeof createTestDb>>;
  const now = new Date("2026-04-15T10:00:00Z");

  beforeAll(async () => {
    t = await createTestDb();
    const stamps = [
      "2025-06-01T10:00:00Z",
      "2025-06-20T10:00:00Z",
      "2026-01-31T20:00:00Z", // 1 Feb in Karachi
      "2026-03-15T10:00:00Z",
      "2026-04-01T10:00:00Z",
      "2026-04-14T21:00:00Z",
    ];
    for (const createdAt of stamps) await t.insert({ createdAt });
    await t.insert({ createdAt: "2026-04-02T10:00:00Z", isBot: true });
  });
  afterAll(async () => {
    await t.db.close();
  });

  it("matches the chart series and the total KPI", async () => {
    const series = await getMonthlySeries(t.sql, "Asia/Karachi", now);
    const kpis = await getKpis(t.sql, "Asia/Karachi", now);
    const csv = monthlySummaryCsv(series);
    const rows = csv
      .replace(BOM, "")
      .trim()
      .split("\r\n")
      .slice(1)
      .map((line) => line.split(","));

    expect(rows.map((r) => r[0])).toEqual(series.map((p) => p.month));
    expect(rows.map((r) => Number(r[1]))).toEqual(series.map((p) => p.downloads));
    expect(rows.reduce((sum, r) => sum + Number(r[1]), 0)).toBe(kpis.total);
    expect(Number(rows.at(-1)?.[1])).toBe(kpis.thisMonth);
    expect(rows.find((r) => r[0] === "2026-02")?.[1]).toBe("1");
  });
});
