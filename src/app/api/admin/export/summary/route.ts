import { adminFromRequest } from "@/lib/auth/guard";
import { csvFilename, csvResponse, monthlySummaryCsv } from "@/lib/csv";
import { runSql } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { getMonthlySeries, localParts } from "@/lib/stats";

export async function GET(request: Request) {
  if (!(await adminFromRequest(request))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const tz = getEnv().ADMIN_TIMEZONE;
  const now = new Date();
  const series = await getMonthlySeries(runSql, tz, now);
  return csvResponse(monthlySummaryCsv(series), csvFilename("monthly-summary", localParts(now, tz).month));
}
