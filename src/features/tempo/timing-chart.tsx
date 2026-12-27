"use client";

import {
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { axisProps, chartColors, chartTooltipStyle } from "@/components/charts/theme";
import type { TempoAnalysis } from "@/lib/scoring/tempo";
import { round } from "@/lib/utils";

export function TimingDeviationChart({ analysis }: { analysis: TempoAnalysis }) {
  const points = analysis.hits.map((h) => ({
    beat: h.expectedIndex + 1,
    deviation: round(h.deviation, 1),
    grade: h.grade,
  }));

  if (points.length === 0) {
    return (
      <p className="text-sm text-muted">No taps landed near a beat this time.</p>
    );
  }

  const early = analysis.hits.filter((h) => h.deviation < 0).length;
  const late = analysis.hits.filter((h) => h.deviation > 0).length;
  const onTime = analysis.hits.filter((h) => h.grade === "perfect" || h.grade === "great").length;

  const lean = Math.round(analysis.meanSignedDeviation);
  const summary =
    Math.abs(lean) <= 5
      ? "You split evenly around the beat."
      : `You tend to play ${Math.abs(lean)} ms ${lean < 0 ? "early, so you rush a little" : "late, so you drag a little"}.`;

  return (
    <div className="space-y-5">
      <p className="text-base">{summary}</p>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 8, right: 12, left: 0, bottom: 16 }}>
            <CartesianGrid stroke={chartColors.grid} vertical={false} />
            <XAxis
              type="number"
              dataKey="beat"
              name="Beat"
              {...axisProps}
              domain={[1, "dataMax"]}
              allowDecimals={false}
              label={{ value: "Beat", position: "insideBottom", offset: -10, fill: chartColors.axis, fontSize: 12 }}
            />
            <YAxis type="number" dataKey="deviation" name="ms" {...axisProps} width={44} unit=" ms" />
            <ReferenceLine y={0} stroke="var(--success)" strokeWidth={2} />
            <Tooltip contentStyle={chartTooltipStyle} formatter={(value, name) => [name === "ms" ? `${value} ms` : value, name === "ms" ? "Offset" : name]} />
            <Scatter data={points} fill={chartColors.tempo} isAnimationActive={false} />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <p className="text-sm text-muted">Below the green line is early, above it is late.</p>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
        <Stat label="Early taps" value={String(early)} />
        <Stat label="Late taps" value={String(late)} />
        <Stat label="Close to the beat" value={`${onTime} of ${analysis.hits.length}`} />
        <Stat label="Missed beats" value={String(analysis.missed)} />
        <Stat label="Extra taps" value={String(analysis.extra)} />
      </dl>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold tabular">{value}</dd>
    </div>
  );
}

/** Compact live cue from signed deviation (ms). */
export function timingCue(deviationMs: number | null): { label: string; tone: string } | null {
  if (deviationMs == null || !Number.isFinite(deviationMs)) return null;
  const abs = Math.abs(deviationMs);
  if (abs <= 25) return { label: "On time", tone: "text-success" };
  if (deviationMs < 0) return { label: abs <= 50 ? "Slightly early" : "Early", tone: "text-warning" };
  return { label: abs <= 50 ? "Slightly late" : "Late", tone: "text-warning" };
}
