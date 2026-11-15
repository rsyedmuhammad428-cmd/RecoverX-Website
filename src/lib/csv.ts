import type { DownloadRow, MonthPoint } from "@/lib/stats";

export const BOM = "﻿";

export type CsvCell = string | number | null | undefined;

/** Quotes when needed and neutralises spreadsheet formula injection. */
export function escapeCell(value: CsvCell): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    text = `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function toCsv(header: readonly string[], rows: readonly CsvCell[][]): string {
  const lines = [header, ...rows].map((row) => row.map(escapeCell).join(","));
  return BOM + lines.join("\r\n") + "\r\n";
}

/** "2026-11-15 14:03:22" in the given time zone. */
export function formatInZone(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}:${get("second")}`;
}

export function rawDownloadsCsv(rows: DownloadRow[], timeZone: string): string {
  return toCsv(
    ["id", "created_at_utc", `created_at_${timeZone}`, "version", "country", "user_agent", "referrer"],
    rows.map((r) => [
      r.id,
      r.createdAt.toISOString(),
      formatInZone(r.createdAt, timeZone),
      r.version,
      r.country,
      r.userAgent,
      r.referrer,
    ]),
  );
}

export function monthlySummaryCsv(points: MonthPoint[]): string {
  return toCsv(
    ["month", "downloads", "unique_ip_hashes"],
    points.map((p) => [p.month, p.downloads, p.uniqueIps]),
  );
}

/** recoverx-downloads-2026-11.csv, or recoverx-monthly-summary-2026-11.csv */
export function csvFilename(kind: "downloads" | "monthly-summary", month: string): string {
  return `recoverx-${kind}-${month}.csv`;
}

export function csvResponse(body: string, filename: string): Response {
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
