import { cn } from "@/lib/utils";
import "./motion.css";

/** Oldest to newest: offset from the beat in % of the width, and height in %. */
const MARKS = [
  [-38, 46],
  [30, 58],
  [-25, 52],
  [20, 66],
  [-16, 60],
  [12.5, 72],
  [-9, 68],
  [6, 78],
  [-3.5, 74],
  [1.5, 86],
] as const;
const TOLERANCE = 8;

/** The timing lane at stage size: taps landing closer and closer to the beat. Decorative. */
export function LaneBackdrop({ mode = "loop", className }: { mode?: "loop" | "once"; className?: string }) {
  return (
    <div className={cn("mk-lane absolute inset-0", mode === "loop" ? "mk-loop" : "mk-once", className)} aria-hidden>
      <div
        className="absolute inset-y-0 left-1/2 -translate-x-1/2 bg-gradient-to-b from-transparent via-success/20 to-transparent"
        style={{ width: `${TOLERANCE * 2}%` }}
      />
      <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-gradient-to-b from-transparent via-success to-transparent" />
      {MARKS.map(([x, h], i) => {
        const color = Math.abs(x) <= TOLERANCE ? "var(--success)" : "var(--tempo)";
        return (
          <span
            key={x}
            className="mk-mark"
            style={{
              left: `${50 + x}%`,
              height: `${h}%`,
              background: color,
              boxShadow: `0 0 36px 2px color-mix(in oklab, ${color} 45%, transparent)`,
              ["--rest" as string]: mode === "loop" ? 0.16 + (i / (MARKS.length - 1)) * 0.84 : 0.8,
              // The loop starts mid-cycle, so the stage is never empty.
              ["--at" as string]: mode === "loop" ? `${i * 600 - 6000}ms` : `${i * 220}ms`,
            }}
          />
        );
      })}
    </div>
  );
}
