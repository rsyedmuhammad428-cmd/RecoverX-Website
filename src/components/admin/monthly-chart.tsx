"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { MonthPoint } from "@/lib/stats";
import { ChartTooltip } from "./chart-tooltip";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function monthLabel(month: string, withYear = true): string {
  const [y, m] = month.split("-");
  const name = MONTHS[Number(m) - 1] ?? m;
  return withYear ? `${name} ${y}` : name;
}

export function MonthlyChart({ data }: { data: MonthPoint[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid vertical={false} stroke="var(--viz-grid)" />
          <XAxis
            dataKey="month"
            tickFormatter={(m: string) => monthLabel(m, false)}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--viz-axis)", fontSize: 12 }}
            interval="preserveStartEnd"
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
              const point = payload?.[0]?.payload as MonthPoint | undefined;
              if (!active || !point) return null;
              return (
                <ChartTooltip
                  title={monthLabel(point.month)}
                  rows={[
                    { label: "Downloads", value: point.downloads },
                    { label: "Unique IPs", value: point.uniqueIps },
                  ]}
                />
              );
            }}
          />
          <Bar dataKey="downloads" isAnimationActive={false} fill="var(--viz-series)" radius={[4, 4, 0, 0]} maxBarSize={40} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
