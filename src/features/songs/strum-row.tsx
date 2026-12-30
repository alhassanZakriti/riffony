"use client";

import { useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";
import { ArrowDown, ArrowUp, X } from "lucide-react";
import type { Timeline } from "@/lib/chords/types";
import { cn } from "@/lib/utils";
import { barMarks, countsOf, type Groove, type Mark, stepAt } from "./strumming";

const SPOKEN: Record<Mark, string> = { D: "down", U: "up", X: "slap", "-": "rest" };

function Stroke({ mark }: { mark: Mark }) {
  if (mark === "D") return <ArrowDown className="size-6" strokeWidth={2.75} />;
  if (mark === "U") return <ArrowUp className="size-6" strokeWidth={2.75} />;
  if (mark === "X") return <X className="size-6" strokeWidth={2.75} />;
  return <span className="block h-0.5 w-2.5 rounded-full bg-current" />;
}

export interface StrumHandle {
  follow: (ms: number) => void;
}

/** One bar of strumming with every step of the count, lit up as the song goes through it. */
export function StrumRow({ timeline, groove, ref }: { timeline: Timeline; groove: Groove; ref: Ref<StrumHandle> }) {
  const cells = useRef<(HTMLLIElement | null)[]>([]);
  const lit = useRef(-1);
  const [bar, setBar] = useState(0);
  const counts = useMemo(() => countsOf(groove), [groove]);
  const marks = useMemo(() => barMarks(timeline, groove, bar), [bar, groove, timeline]);
  const perBeat = groove.strum.length / groove.beats;

  useImperativeHandle(
    ref,
    () => ({
      follow: (ms) => {
        const at = stepAt(timeline, groove, Math.min(ms, timeline.durationMs - 1));
        setBar(at.bar);
        const step = ms > 0 ? at.step : -1;
        if (step === lit.current) return;
        cells.current[lit.current]?.removeAttribute("data-now");
        cells.current[step]?.setAttribute("data-now", "");
        lit.current = step;
      },
    }),
    [groove, timeline],
  );

  return (
    <section aria-label="Strumming">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-muted">
        <h2>Strumming</h2>
        <p className="flex flex-wrap gap-x-3">
          {(["D", "U", "-", "X"] as const)
            .filter((m) => groove.strum.includes(m))
            .map((m) => (
              <span key={m} className="inline-flex items-center gap-1 [&_svg]:size-4">
                <Stroke mark={m} />
                {SPOKEN[m]}
              </span>
            ))}
        </p>
      </div>
      <p className="sr-only">{marks.map((m) => SPOKEN[m]).join(", ")}</p>
      <ol
        aria-hidden
        className={cn("mt-2 grid gap-1", groove.strum.length > 8 && "max-sm:grid-cols-8!")}
        style={{ gridTemplateColumns: `repeat(${groove.strum.length}, minmax(0, 1fr))` }}
      >
        {marks.map((mark, i) => (
          <li
            key={i}
            ref={(el) => {
              cells.current[i] = el;
            }}
            className={cn(
              "group flex flex-col items-center gap-1 rounded-md bg-bg pt-2 pb-1.5 ring-1 ring-line ring-inset data-now:bg-brand data-now:text-brand-fg data-now:ring-brand",
              mark === "-" ? "text-subtle" : mark === "X" ? "text-tempo" : "text-fg",
            )}
          >
            <span className="flex h-7 items-center">
              <Stroke mark={mark} />
            </span>
            <span className={cn("text-xs group-data-now:text-brand-fg", i % perBeat ? "text-subtle" : "font-semibold text-muted")}>
              {counts[i]}
            </span>
          </li>
        ))}
      </ol>
      {groove.feel === "shuffle" && <p className="mt-2 text-sm text-muted">Swing it: long, short, long, short.</p>}
    </section>
  );
}
