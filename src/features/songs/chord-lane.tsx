"use client";

import { useImperativeHandle, useMemo, useRef, useState, type KeyboardEvent, type Ref, type SyntheticEvent } from "react";
import { chordName, spokenChordName } from "@/lib/chords/theory";
import { LOW_CONFIDENCE, type Chord, type Timeline } from "@/lib/chords/types";
import type { AccidentalPreference } from "@/types";
import { cn } from "@/lib/utils";
import { beatAt, beatGrid, type Loop } from "./timeline";

/** Wide enough for a finger, even when a chord lasts one beat. */
const BEAT_PX = 44;
/** After someone moves the lane by hand, it waits this long before following the song again. */
const HANDS_OFF_MS = 3000;

export interface LaneHandle {
  follow: (ms: number) => void;
}

/** The whole song from left to right, one block for each chord, as wide as it is long. */
export function ChordLane({
  timeline,
  shown,
  current,
  loop,
  accidentals,
  onPick,
  ref,
}: {
  timeline: Timeline;
  /** The chord to write on each block. */
  shown: (Chord | null)[];
  current: number;
  loop: Loop | null;
  accidentals: AccidentalPreference;
  onPick: (index: number) => void;
  ref: Ref<LaneHandle>;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const blocks = useRef<(HTMLButtonElement | null)[]>([]);
  const handsOffUntil = useRef(0);
  const [focused, setFocused] = useState(0);

  const { at, width } = useMemo(() => {
    const grid = beatGrid(timeline);
    const zero = beatAt(grid, 0);
    const at = (ms: number) => (beatAt(grid, ms) - zero) * BEAT_PX;
    return { at, width: at(timeline.durationMs) };
  }, [timeline]);

  useImperativeHandle(
    ref,
    () => ({
      follow: (ms) => {
        if (scroller.current && performance.now() > handsOffUntil.current) scroller.current.scrollLeft = at(ms);
      },
    }),
    [at],
  );

  const holdOff = (e: SyntheticEvent) => {
    handsOffUntil.current = e.timeStamp + HANDS_OFF_MS;
  };

  const onKey = (e: KeyboardEvent, index: number) => {
    const to = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: shown.length - 1 }[e.key];
    if (to === undefined || !shown.length) return;
    e.preventDefault();
    holdOff(e);
    const next = Math.min(shown.length - 1, Math.max(0, to));
    setFocused(next);
    blocks.current[next]?.focus();
  };

  const tabStop = Math.min(focused, shown.length - 1);

  return (
    <div className="relative overflow-hidden rounded-lg bg-bg ring-1 ring-line ring-inset">
      <div
        ref={scroller}
        role="group"
        aria-label="Chords of the song, in order. Use the arrow keys to move between them."
        onWheel={holdOff}
        onPointerDown={holdOff}
        onTouchMove={holdOff}
        className="flex overflow-x-auto overscroll-x-contain py-3 [scrollbar-width:thin]"
      >
        <div className="w-[30%] shrink-0" />
        <div className="relative h-20 shrink-0" style={{ width }}>
          {/* One tick for each beat. */}
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-2"
            style={{ background: `repeating-linear-gradient(to right, var(--line-strong) 0 1px, transparent 1px ${BEAT_PX}px)` }}
          />
          {timeline.spans.map((span, i) => {
            const chord = shown[i];
            const guess = chord !== null && span.confidence < LOW_CONFIDENCE;
            const left = at(span.startMs);
            const muted = loop && (span.startMs < loop.startMs || span.startMs >= loop.endMs);
            return (
              <button
                key={i}
                ref={(el) => {
                  blocks.current[i] = el;
                }}
                type="button"
                tabIndex={i === tabStop ? 0 : -1}
                aria-current={i === current ? "true" : undefined}
                aria-label={chord ? `${spokenChordName(chord, accidentals)}${guess ? ", a guess" : ""}` : "No chord"}
                onClick={() => {
                  setFocused(i);
                  onPick(i);
                }}
                onKeyDown={(e) => onKey(e, i)}
                className={cn(
                  "absolute top-0 flex h-16 items-center overflow-hidden rounded-md border px-1.5 text-left font-display font-bold whitespace-nowrap transition-colors focus-visible:outline-offset-0",
                  i === current ? "border-brand bg-brand text-brand-fg" : "border-line-strong bg-surface text-fg hover:bg-elevated",
                  guess && "border-2 border-dashed",
                  guess && i === current && "border-brand-fg",
                  !chord && "bg-transparent text-subtle hover:bg-elevated",
                  !chord && i !== current && "border-transparent",
                  muted && "opacity-40",
                )}
                style={{ left, width: Math.max(16, at(span.endMs) - left - 3) }}
              >
                {chord ? chordName(chord, accidentals) : "–"}
                {guess && "?"}
              </button>
            );
          })}
        </div>
        <div className="w-[70%] shrink-0" />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-[30%] w-0.5 bg-accent" />
    </div>
  );
}
