"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DailyPoint } from "@/features/gamification/stats";
import { axisProps, chartColors, chartTooltipStyle } from "@/components/charts/theme";
import { SKILLS_META } from "@/lib/product/skills";

export function ScoreChart({ data }: { data: DailyPoint[] }) {
  const trained = SKILLS_META.filter((s) => data.some((d) => d[s.id] != null));
  if (trained.length === 0) {
    return (
      <p className="flex h-56 items-center justify-center text-center text-sm text-muted">
        Your scores will be charted here after your first session.
      </p>
    );
  }

  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        {trained.map((s) => (
          <li key={s.id} className={`${s.className} flex items-center gap-2`}>
            <span className="h-1 w-4 rounded-full bg-skill" aria-hidden />
            {s.name}
          </li>
        ))}
      </ul>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
            <CartesianGrid stroke={chartColors.grid} vertical={false} />
            <XAxis dataKey="label" {...axisProps} minTickGap={28} />
            <YAxis domain={[0, 100]} {...axisProps} width={36} />
            <Tooltip contentStyle={chartTooltipStyle} />
            {trained.map((s) => (
              <Line
                key={s.id}
                type="linear"
                dataKey={s.id}
                name={s.name}
                stroke={chartColors[s.id]}
                strokeWidth={2}
                // Dots keep a skill trained on a single day visible.
                dot={{ r: 2.5, strokeWidth: 0, fill: chartColors[s.id] }}
                connectNulls
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
