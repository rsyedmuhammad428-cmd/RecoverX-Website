"use client";

import { useState } from "react";
import type { HeatCell } from "@/lib/stats";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const LEVELS = 6;

function level(value: number, max: number): number {
  if (value === 0 || max === 0) return 0;
  return Math.max(1, Math.ceil((value / max) * LEVELS));
}

export function Heatmap({ data }: { data: HeatCell[] }) {
  const [active, setActive] = useState<HeatCell | null>(null);
  const max = data.reduce((m, c) => Math.max(m, c.downloads), 0);

  return (
    <div>
      <p className="mb-3 h-5 text-sm text-muted-foreground" aria-live="polite">
        {active ? (
          <>
            <span className="font-medium text-foreground">
              {WEEKDAYS[active.weekday - 1]} {String(active.hour).padStart(2, "0")}:00
            </span>
            {" · "}
            <span className="font-mono tabular-nums">{active.downloads.toLocaleString("en-US")}</span> downloads
          </>
        ) : (
          "Hover a cell to see the count."
        )}
      </p>
      <div className="overflow-x-auto">
        <div
          className="grid min-w-[560px] gap-[2px]"
          style={{ gridTemplateColumns: "2.5rem repeat(24, minmax(0, 1fr))" }}
          onMouseLeave={() => setActive(null)}
        >
          {WEEKDAYS.map((day, d) => (
            <div key={day} className="contents">
              <div className="flex items-center text-xs text-muted-foreground">{day}</div>
              {data
                .filter((c) => c.weekday === d + 1)
                .map((cell) => (
                  <button
                    key={`${cell.weekday}-${cell.hour}`}
                    type="button"
                    aria-label={`${day} ${cell.hour}:00, ${cell.downloads} downloads`}
                    onMouseEnter={() => setActive(cell)}
                    onFocus={() => setActive(cell)}
                    className="aspect-square min-h-4 rounded-[3px] outline-offset-1 hover:outline-2 hover:outline-foreground/60 focus-visible:outline-2 focus-visible:outline-foreground"
                    style={{ background: `var(--heat-${level(cell.downloads, max)})` }}
                  />
                ))}
            </div>
          ))}
          <div />
          {Array.from({ length: 24 }, (_, h) => (
            <div key={h} className="pt-1 text-center text-[10px] text-muted-foreground">
              {h % 3 === 0 ? String(h).padStart(2, "0") : ""}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
        <span>Fewer</span>
        {Array.from({ length: LEVELS + 1 }, (_, i) => (
          <span key={i} className="size-3 rounded-[3px]" style={{ background: `var(--heat-${i})` }} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
