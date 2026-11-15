import { ChevronLeft, ChevronRight, FileSpreadsheet, Inbox } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatInZone } from "@/lib/csv";
import { filtersToQuery } from "@/lib/filters";
import type { DownloadFilters, DownloadRow } from "@/lib/stats";
import { describeUserAgent, referrerHost } from "@/lib/ua";
import { cn } from "@/lib/utils";

const selectClass =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

function pageHref(filters: DownloadFilters, page: number): string {
  const query = filtersToQuery(filters);
  const params = new URLSearchParams(query);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/admin?${qs}#downloads` : "/admin#downloads";
}

export function DownloadsTable({
  rows,
  total,
  filters,
  page,
  pageSize,
  versions,
  countries,
  timeZone,
}: {
  rows: DownloadRow[];
  total: number;
  filters: DownloadFilters;
  page: number;
  pageSize: number;
  versions: string[];
  countries: string[];
  timeZone: string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const query = filtersToQuery(filters);
  const exportQs = query ? `?${query}` : "";
  const firstRow = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastRow = Math.min(page * pageSize, total);
  const filtered = query !== "";

  return (
    <Card id="downloads" className="scroll-mt-6">
      <CardHeader className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <CardTitle>Download log</CardTitle>
          <CardDescription>Newest first · times in {timeZone}</CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/admin/export/raw${exportQs}`} className={buttonVariants({ variant: "outline" })}>
            <FileSpreadsheet aria-hidden />
            Export rows (CSV)
          </a>
          <a href="/api/admin/export/summary" className={buttonVariants({ variant: "outline" })}>
            <FileSpreadsheet aria-hidden />
            Monthly summary (CSV)
          </a>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <form method="get" action="/admin#downloads" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto]">
          <div className="grid gap-1.5">
            <Label htmlFor="from">From</Label>
            <Input id="from" name="from" type="date" defaultValue={filters.from} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="to">To</Label>
            <Input id="to" name="to" type="date" defaultValue={filters.to} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="version">Version</Label>
            <select id="version" name="version" defaultValue={filters.version ?? ""} className={selectClass}>
              <option value="">All versions</option>
              {versions.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="country">Country</Label>
            <select id="country" name="country" defaultValue={filters.country ?? ""} className={selectClass}>
              <option value="">All countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className={buttonVariants()}>
              Apply
            </button>
            {filtered && (
              <a href="/admin#downloads" className={buttonVariants({ variant: "ghost" })}>
                Reset
              </a>
            )}
          </div>
        </form>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-14 text-center">
            <Inbox aria-hidden className="size-6 text-muted-foreground" />
            <p className="font-medium">{filtered ? "No downloads match these filters" : "No downloads yet"}</p>
            <p className="text-sm text-muted-foreground">
              {filtered ? "Try a wider date range or reset the filters." : "Rows appear here after the first download."}
            </p>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Version</TableHead>
                  <TableHead>Country</TableHead>
                  <TableHead>Browser</TableHead>
                  <TableHead>Referrer</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-mono text-xs tabular-nums">
                      <time dateTime={row.createdAt.toISOString()}>{formatInZone(row.createdAt, timeZone)}</time>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{row.version}</TableCell>
                    <TableCell>{row.country ?? "—"}</TableCell>
                    <TableCell title={row.userAgent ?? undefined}>{describeUserAgent(row.userAgent)}</TableCell>
                    <TableCell className="max-w-56 truncate" title={row.referrer ?? undefined}>
                      {referrerHost(row.referrer)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <p className="text-muted-foreground tabular-nums">
                {firstRow.toLocaleString("en-US")}–{lastRow.toLocaleString("en-US")} of {total.toLocaleString("en-US")}
              </p>
              <div className="flex items-center gap-2">
                <a
                  href={pageHref(filters, page - 1)}
                  aria-disabled={page <= 1}
                  className={cn(buttonVariants({ variant: "outline" }), page <= 1 && "pointer-events-none opacity-50")}
                >
                  <ChevronLeft aria-hidden />
                  Previous
                </a>
                <span className="text-muted-foreground tabular-nums">
                  Page {page} of {pages}
                </span>
                <a
                  href={pageHref(filters, page + 1)}
                  aria-disabled={page >= pages}
                  className={cn(buttonVariants({ variant: "outline" }), page >= pages && "pointer-events-none opacity-50")}
                >
                  Next
                  <ChevronRight aria-hidden />
                </a>
              </div>
            </nav>
          </>
        )}
      </CardContent>
    </Card>
  );
}
