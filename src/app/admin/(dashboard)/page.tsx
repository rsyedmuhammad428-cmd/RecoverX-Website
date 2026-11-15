import Image from "next/image";
import { ArrowDownRight, ArrowUpRight, Download, LogOut, Minus } from "lucide-react";
import { DownloadsTable } from "@/components/admin/downloads-table";
import { Heatmap } from "@/components/admin/heatmap";
import { HourlyChart } from "@/components/admin/hourly-chart";
import { MonthlyChart } from "@/components/admin/monthly-chart";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth/guard";
import { runSql } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { parseFilters } from "@/lib/filters";
import {
  getFilterOptions,
  getHeatmap,
  getHourly,
  getKpis,
  getMonthlySeries,
  listDownloads,
  type Kpis,
} from "@/lib/stats";
import { logout } from "../actions";

const PAGE_SIZE = 25;

function fmt(n: number): string {
  return n.toLocaleString("en-US");
}

function ChangeTile({ kpis }: { kpis: Kpis }) {
  const pct = kpis.changePct;
  const Icon = pct === null || pct === 0 ? Minus : pct > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <Card>
      <CardHeader>
        <CardDescription>Change vs previous month</CardDescription>
        <CardTitle className="flex items-center gap-1.5 text-3xl font-semibold tabular-nums">
          <Icon aria-hidden className="size-6 text-muted-foreground" />
          {pct === null ? "—" : `${pct > 0 ? "+" : ""}${pct.toFixed(1)}%`}
        </CardTitle>
      </CardHeader>
      <CardContent className="text-xs text-muted-foreground">
        {pct === null
          ? "No downloads last month to compare with."
          : `This month so far vs ${fmt(kpis.previousMonth)} last month.`}
      </CardContent>
    </Card>
  );
}

function KpiTile({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-3xl font-semibold tabular-nums">{fmt(value)}</CardTitle>
      </CardHeader>
      <CardContent className="text-xs text-muted-foreground">{note}</CardContent>
    </Card>
  );
}

function EmptyChart() {
  return (
    <div className="flex h-56 flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-center">
      <Download aria-hidden className="size-6 text-muted-foreground" />
      <p className="font-medium">No downloads yet</p>
      <p className="text-sm text-muted-foreground">Charts appear after the first download.</p>
    </div>
  );
}

export default async function AdminDashboardPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const tz = getEnv().ADMIN_TIMEZONE;
  const filters = parseFilters(await searchParams);
  const now = new Date();

  const [kpis, monthly, hourly, heatmap, table, options] = await Promise.all([
    getKpis(runSql, tz, now),
    getMonthlySeries(runSql, tz, now),
    getHourly(runSql, tz),
    getHeatmap(runSql, tz),
    listDownloads(runSql, tz, filters, filters.page, PAGE_SIZE),
    getFilterOptions(runSql),
  ]);
  const last12 = monthly.slice(-12);
  const empty = kpis.total === 0;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Image src="/images/logo.png" alt="" width={40} height={40} className="rounded-lg" />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Download statistics</h1>
            <p className="text-sm text-muted-foreground">
              Counts download starts (clicks on Download), not completed downloads or installs. Repeat clicks from
              the same visitor within 10 minutes count once. Bots are excluded.
            </p>
          </div>
        </div>
        <form action={logout}>
          <Button type="submit" variant="outline">
            <LogOut aria-hidden />
            Sign out
          </Button>
        </form>
      </header>

      <section aria-label="Headline numbers" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label="Total download starts" value={kpis.total} note="All time" />
        <KpiTile label="This month" value={kpis.thisMonth} note={`Calendar month in ${tz}`} />
        <KpiTile label="Today" value={kpis.today} note={`Since midnight in ${tz}`} />
        <ChangeTile kpis={kpis} />
      </section>

      <section className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Download starts per month</CardTitle>
            <CardDescription>Last 12 months · {tz}</CardDescription>
          </CardHeader>
          <CardContent>{empty ? <EmptyChart /> : <MonthlyChart data={last12} />}</CardContent>
        </Card>
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Time of day</CardTitle>
            <CardDescription>Download starts by hour · {tz}</CardDescription>
          </CardHeader>
          <CardContent>{empty ? <EmptyChart /> : <HourlyChart data={hourly} />}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Weekday × hour</CardTitle>
            <CardDescription>Download starts · {tz}</CardDescription>
          </CardHeader>
          <CardContent>{empty ? <EmptyChart /> : <Heatmap data={heatmap} />}</CardContent>
        </Card>
      </section>

      <section className="mt-6">
        <DownloadsTable
          rows={table.rows}
          total={table.total}
          filters={filters}
          page={filters.page}
          pageSize={PAGE_SIZE}
          versions={options.versions}
          countries={options.countries}
          timeZone={tz}
        />
      </section>
    </main>
  );
}
