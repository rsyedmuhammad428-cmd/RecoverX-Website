"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { HourPoint } from "@/lib/stats";
import { ChartTooltip } from "./chart-tooltip";

export function hourLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function HourlyChart({ data }: { data: HourPoint[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} stroke="var(--viz-grid)" />
          <XAxis
            dataKey="hour"
            tickFormatter={(h: number) => String(h).padStart(2, "0")}
            ticks={[0, 3, 6, 9, 12, 15, 18, 21]}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--viz-axis)", fontSize: 12 }}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--viz-axis)", fontSize: 12 }}
            width={48}
          />
          <Tooltip
            cursor={{ fill: "var(--viz-grid)", opacity: 0.5 }}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as HourPoint | undefined;
              if (!active || !point) return null;
              return (
                <ChartTooltip
                  title={`${hourLabel(point.hour)} – ${hourLabel((point.hour + 1) % 24)}`}
                  rows={[{ label: "Downloads", value: point.downloads }]}
                />
              );
            }}
          />
          <Bar dataKey="downloads" isAnimationActive={false} fill="var(--viz-series)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
