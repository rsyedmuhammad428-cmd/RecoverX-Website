import { adminFromRequest } from "@/lib/auth/guard";
import { csvFilename, csvResponse, rawDownloadsCsv } from "@/lib/csv";
import { runSql } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { parseFilters } from "@/lib/filters";
import { exportDownloads, localParts } from "@/lib/stats";

export async function GET(request: Request) {
  if (!(await adminFromRequest(request))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const tz = getEnv().ADMIN_TIMEZONE;
  const filters = parseFilters(new URL(request.url).searchParams);
  const rows = await exportDownloads(runSql, tz, filters);
  const month = localParts(new Date(), tz).month;
  return csvResponse(rawDownloadsCsv(rows, tz), csvFilename("downloads", month));
}
