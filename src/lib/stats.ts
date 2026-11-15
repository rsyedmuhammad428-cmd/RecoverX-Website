/**
 * Download statistics. Every query excludes bots and buckets time in the
 * admin time zone. Queries are plain parameterised SQL so they run the same
 * through Prisma in the app and through an in-process Postgres in tests.
 */

export type SqlRunner = <T>(text: string, params: unknown[]) => Promise<T[]>;

export interface DownloadFilters {
  from?: string; // YYYY-MM-DD, inclusive, in the admin time zone
  to?: string; // YYYY-MM-DD, inclusive, in the admin time zone
  version?: string;
  country?: string;
}

export interface Kpis {
  total: number;
  thisMonth: number;
  previousMonth: number;
  today: number;
  /** Percent change of this month (to date) vs the whole previous month; null when previous is 0. */
  changePct: number | null;
}

export interface MonthPoint {
  month: string; // YYYY-MM
  downloads: number;
  uniqueIps: number;
}

export interface HourPoint {
  hour: number; // 0-23
  downloads: number;
}

export interface HeatCell {
  weekday: number; // 1 = Monday ... 7 = Sunday
  hour: number;
  downloads: number;
}

export interface DownloadRow {
  id: string;
  createdAt: Date;
  version: string;
  country: string | null;
  userAgent: string | null;
  referrer: string | null;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Builds the shared WHERE clause and appends its values to `params`. The time
 * zone is only bound when a date filter needs it, because Postgres rejects
 * parameters the statement does not use.
 */
export function buildWhere(filters: DownloadFilters, timeZone: string, params: unknown[]): string {
  const clauses = [`"isBot" = false`];
  let tzRef: string | null = null;
  const tz = () => {
    if (!tzRef) {
      params.push(timeZone);
      tzRef = `$${params.length}::text`;
    }
    return tzRef;
  };
  if (filters.from && DATE_RE.test(filters.from)) {
    params.push(filters.from);
    const ref = `$${params.length}`;
    clauses.push(`"createdAt" >= (${ref}::date)::timestamp AT TIME ZONE ${tz()}`);
  }
  if (filters.to && DATE_RE.test(filters.to)) {
    params.push(filters.to);
    const ref = `$${params.length}`;
    clauses.push(`"createdAt" < (${ref}::date + 1)::timestamp AT TIME ZONE ${tz()}`);
  }
  if (filters.version) {
    params.push(filters.version);
    clauses.push(`"version" = $${params.length}`);
  }
  if (filters.country) {
    params.push(filters.country);
    clauses.push(`"country" = $${params.length}`);
  }
  return clauses.join(" AND ");
}

/** "YYYY-MM" and "YYYY-MM-DD" for an instant, as seen in the given time zone. */
export function localParts(date: Date, timeZone: string): { month: string; day: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const month = `${get("year")}-${get("month")}`;
  return { month, day: `${month}-${get("day")}` };
}

export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const index = y * 12 + (m - 1) + delta;
  const year = Math.floor(index / 12);
  const mm = (index % 12) + 1;
  return `${year}-${String(mm).padStart(2, "0")}`;
}

/** Every month from start to end inclusive, with missing months as zero. */
export function fillMonths(rows: MonthPoint[], start: string, end: string): MonthPoint[] {
  const byMonth = new Map(rows.map((r) => [r.month, r]));
  const out: MonthPoint[] = [];
  for (let month = start; month <= end; month = addMonths(month, 1)) {
    out.push(byMonth.get(month) ?? { month, downloads: 0, uniqueIps: 0 });
  }
  return out;
}

export async function getKpis(sql: SqlRunner, timeZone: string, now = new Date()): Promise<Kpis> {
  const [row] = await sql<{ total: number; this_month: number; prev_month: number; today: number }>(
    `SELECT
       count(*)::int AS total,
       count(*) FILTER (WHERE date_trunc('month', "createdAt" AT TIME ZONE $1)
                            = date_trunc('month', $2::timestamptz AT TIME ZONE $1))::int AS this_month,
       count(*) FILTER (WHERE date_trunc('month', "createdAt" AT TIME ZONE $1)
                            = date_trunc('month', $2::timestamptz AT TIME ZONE $1) - interval '1 month')::int AS prev_month,
       count(*) FILTER (WHERE date_trunc('day', "createdAt" AT TIME ZONE $1)
                            = date_trunc('day', $2::timestamptz AT TIME ZONE $1))::int AS today
     FROM "Download"
     WHERE "isBot" = false AND "createdAt" <= $2::timestamptz`,
    [timeZone, now.toISOString()],
  );
  const total = Number(row?.total ?? 0);
  const thisMonth = Number(row?.this_month ?? 0);
  const previousMonth = Number(row?.prev_month ?? 0);
  return {
    total,
    thisMonth,
    previousMonth,
    today: Number(row?.today ?? 0),
    changePct: previousMonth === 0 ? null : ((thisMonth - previousMonth) / previousMonth) * 100,
  };
}

/**
 * Downloads and unique IP hashes per month, zero-filled from the first month
 * with data (or `minMonths` back, whichever is earlier) to the current month.
 * The dashboard chart and the summary CSV both come from this function.
 */
export async function getMonthlySeries(
  sql: SqlRunner,
  timeZone: string,
  now = new Date(),
  minMonths = 12,
): Promise<MonthPoint[]> {
  const rows = await sql<{ month: string; downloads: number; unique_ips: number }>(
    `SELECT to_char("createdAt" AT TIME ZONE $1, 'YYYY-MM') AS month,
            count(*)::int AS downloads,
            count(DISTINCT "ipHash")::int AS unique_ips
     FROM "Download"
     WHERE "isBot" = false AND "createdAt" <= $2::timestamptz
     GROUP BY 1
     ORDER BY 1`,
    [timeZone, now.toISOString()],
  );
  const points = rows.map((r) => ({
    month: r.month,
    downloads: Number(r.downloads),
    uniqueIps: Number(r.unique_ips),
  }));
  const end = localParts(now, timeZone).month;
  const windowStart = addMonths(end, -(minMonths - 1));
  const first = points[0]?.month;
  const start = first && first < windowStart ? first : windowStart;
  return fillMonths(points, start, end);
}

export async function getHourly(sql: SqlRunner, timeZone: string): Promise<HourPoint[]> {
  const rows = await sql<{ hour: number; downloads: number }>(
    `SELECT EXTRACT(HOUR FROM "createdAt" AT TIME ZONE $1)::int AS hour, count(*)::int AS downloads
     FROM "Download" WHERE "isBot" = false GROUP BY 1`,
    [timeZone],
  );
  const byHour = new Map(rows.map((r) => [Number(r.hour), Number(r.downloads)]));
  return Array.from({ length: 24 }, (_, hour) => ({ hour, downloads: byHour.get(hour) ?? 0 }));
}

export async function getHeatmap(sql: SqlRunner, timeZone: string): Promise<HeatCell[]> {
  const rows = await sql<{ weekday: number; hour: number; downloads: number }>(
    `SELECT EXTRACT(ISODOW FROM "createdAt" AT TIME ZONE $1)::int AS weekday,
            EXTRACT(HOUR FROM "createdAt" AT TIME ZONE $1)::int AS hour,
            count(*)::int AS downloads
     FROM "Download" WHERE "isBot" = false GROUP BY 1, 2`,
    [timeZone],
  );
  const key = (w: number, h: number) => w * 100 + h;
  const map = new Map(rows.map((r) => [key(Number(r.weekday), Number(r.hour)), Number(r.downloads)]));
  const cells: HeatCell[] = [];
  for (let weekday = 1; weekday <= 7; weekday++) {
    for (let hour = 0; hour < 24; hour++) {
      cells.push({ weekday, hour, downloads: map.get(key(weekday, hour)) ?? 0 });
    }
  }
  return cells;
}

export async function listDownloads(
  sql: SqlRunner,
  timeZone: string,
  filters: DownloadFilters,
  page: number,
  pageSize: number,
): Promise<{ rows: DownloadRow[]; total: number }> {
  const params: unknown[] = [];
  const where = buildWhere(filters, timeZone, params);
  const [countRow] = await sql<{ total: number }>(
    `SELECT count(*)::int AS total FROM "Download" WHERE ${where}`,
    params,
  );
  const pageParams = [...params, pageSize, (Math.max(page, 1) - 1) * pageSize];
  const rows = await sql<DownloadRow>(
    `SELECT "id", "createdAt", "version", "country", "userAgent", "referrer"
     FROM "Download" WHERE ${where}
     ORDER BY "createdAt" DESC, "id" DESC
     LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}`,
    pageParams,
  );
  return { rows: rows.map(normalizeRow), total: Number(countRow?.total ?? 0) };
}

export const MAX_EXPORT_ROWS = 100_000;

export async function exportDownloads(
  sql: SqlRunner,
  timeZone: string,
  filters: DownloadFilters,
): Promise<DownloadRow[]> {
  const params: unknown[] = [];
  const where = buildWhere(filters, timeZone, params);
  params.push(MAX_EXPORT_ROWS);
  const rows = await sql<DownloadRow>(
    `SELECT "id", "createdAt", "version", "country", "userAgent", "referrer"
     FROM "Download" WHERE ${where}
     ORDER BY "createdAt" DESC, "id" DESC
     LIMIT $${params.length}`,
    params,
  );
  return rows.map(normalizeRow);
}

export async function getFilterOptions(
  sql: SqlRunner,
): Promise<{ versions: string[]; countries: string[] }> {
  const versions = await sql<{ v: string }>(
    `SELECT DISTINCT "version" AS v FROM "Download" WHERE "isBot" = false ORDER BY 1 DESC`,
    [],
  );
  const countries = await sql<{ c: string }>(
    `SELECT DISTINCT "country" AS c FROM "Download"
     WHERE "isBot" = false AND "country" IS NOT NULL ORDER BY 1`,
    [],
  );
  return { versions: versions.map((r) => r.v), countries: countries.map((r) => r.c) };
}

function normalizeRow(row: DownloadRow): DownloadRow {
  return { ...row, createdAt: row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt) };
}
