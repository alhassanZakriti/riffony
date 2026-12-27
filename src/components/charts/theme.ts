export const chartColors = {
  grid: "var(--line)",
  axis: "var(--subtle)",
  accent: "var(--accent)",
  muted: "var(--muted)",
  tempo: "var(--tempo)",
  fingers: "var(--fingers)",
  notes: "var(--notes)",
  fretboard: "var(--fretboard)",
  voice: "var(--voice)",
};

export const axisProps = {
  tick: { fill: chartColors.axis, fontSize: 12 },
  axisLine: false,
  tickLine: false,
} as const;

export const chartTooltipStyle = {
  background: "var(--elevated)",
  border: "1px solid var(--line-strong)",
  borderRadius: 12,
  fontSize: 13,
  color: "var(--fg)",
};
