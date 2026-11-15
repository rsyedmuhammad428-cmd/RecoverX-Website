export function ChartTooltip({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; value: number }[];
}) {
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="mb-1 font-medium">{title}</p>
      {rows.map((row) => (
        <p key={row.label} className="flex items-center justify-between gap-6 text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm" style={{ background: "var(--viz-series)" }} />
            {row.label}
          </span>
          <span className="font-mono font-medium text-foreground tabular-nums">
            {row.value.toLocaleString("en-US")}
          </span>
        </p>
      ))}
    </div>
  );
}
