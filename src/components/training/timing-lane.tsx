import { cn, clamp } from "@/lib/utils";

/**
 * RIFFONY's core picture: a target in the middle and where you actually landed.
 * Left is early / flat, right is late / sharp. Older marks fade behind the latest.
 */
export function TimingLane({
  marks,
  span = 120,
  tolerance = 25,
  leftLabel = "Early",
  centerLabel = "On the beat",
  rightLabel = "Late",
  active = true,
  className,
}: {
  /** Signed offsets, oldest first. */
  marks: number[];
  /** Offset shown at each edge. */
  span?: number;
  /** Offset that counts as on target; drawn as the band. */
  tolerance?: number;
  leftLabel?: string;
  centerLabel?: string;
  rightLabel?: string;
  active?: boolean;
  className?: string;
}) {
  const recent = marks.slice(-10);
  const at = (v: number) => clamp(50 + (v / span) * 50, 2, 98);
  const band = Math.min(100, (tolerance / span) * 100);

  return (
    <div className={cn("w-full", className)}>
      <div className="relative h-16 overflow-hidden rounded-lg bg-surface ring-1 ring-line" aria-hidden>
        <div className="absolute inset-y-0 bg-success/18" style={{ left: `${50 - band / 2}%`, width: `${band}%` }} />
        <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-success" />
        {recent.map((v, i) => {
          const last = i === recent.length - 1;
          const onTarget = Math.abs(v) <= tolerance;
          return (
            <span
              key={marks.length - recent.length + i}
              className={cn(
                "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full",
                last ? "h-11 w-1.5" : "h-6 w-1",
                !active ? "bg-subtle" : onTarget ? "bg-success" : "bg-warning",
              )}
              style={{ left: `${at(v)}%`, opacity: last ? 1 : 0.2 + (i / recent.length) * 0.4 }}
            />
          );
        })}
      </div>
      <div className="mt-2 grid grid-cols-3 text-xs text-muted">
        <span>{leftLabel}</span>
        <span className="text-center">{centerLabel}</span>
        <span className="text-right">{rightLabel}</span>
      </div>
    </div>
  );
}
