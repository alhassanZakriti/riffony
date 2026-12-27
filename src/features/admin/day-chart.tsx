"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { axisProps, chartColors, chartTooltipStyle } from "@/components/charts/theme";
import type { DayCount } from "./range";

const label = (day: string) =>
  new Date(day).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export function DayChart({ data, name }: { data: DayCount[]; name: string }) {
  return (
    <>
      <div className="h-52" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ left: -8, right: 8 }} accessibilityLayer={false}>
            <CartesianGrid stroke={chartColors.grid} vertical={false} />
            <XAxis dataKey="day" tickFormatter={label} {...axisProps} minTickGap={28} />
            <YAxis {...axisProps} width={36} allowDecimals={false} />
            <Tooltip
              contentStyle={chartTooltipStyle}
              cursor={{ fill: "var(--elevated)" }}
              labelFormatter={(day) => label(String(day))}
            />
            <Bar
              dataKey="count"
              name={name}
              fill={chartColors.accent}
              radius={[4, 4, 0, 0]}
              maxBarSize={24}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{name} by day</caption>
        <tbody>
          {data
            .filter((d) => d.count > 0)
            .map((d) => (
              <tr key={d.day}>
                <th scope="row">{label(d.day)}</th>
                <td>{d.count}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </>
  );
}
