import { parseChord } from "@/lib/chords/theory";
import type { Chord, ChordSpan, Timeline } from "@/lib/chords/types";

export const sameChord = (a: Chord | null, b: Chord | null) =>
  a === b || (!!a && !!b && a.root === b.root && a.quality === b.quality && a.bass === b.bass);

/* Writing chords down */

export interface Slot {
  chord: Chord | null;
  /** Share of the bar, 0 to 1. */
  share: number;
}

const HOLD = /^[./]$/;

/**
 * Reads chords as people type them. With bar lines, "G . D | C" shares a bar between its chords and "."
 * holds the chord before it. Without any, each chord gets a bar of its own.
 */
export function readBars(text: string): { bars: Slot[][] } | { unknown: string } {
  const lined = text.includes("|");
  const groups = (lined ? text.split(/[|\n]/) : text.split(/[\s,]+/)).map((g) => g.split(/[\s,]+/).filter(Boolean));
  const bars: Slot[][] = [];
  let last: Chord | null = null;
  for (const tokens of groups) {
    if (!tokens.length) continue;
    const bar: Slot[] = [];
    for (const token of tokens) {
      if (!HOLD.test(token)) {
        const chord = parseChord(token);
        if (chord === undefined) return { unknown: token };
        last = chord;
      }
      bar.push({ chord: last, share: 1 / tokens.length });
    }
    bars.push(bar);
  }
  return { bars };
}

export function timelineFromBars(
  bars: Slot[][],
  { bpm, beatsPerBar, key = null, repeat = 1 }: { bpm: number; beatsPerBar: number; key?: Timeline["key"]; repeat?: number },
): Timeline {
  const beatMs = 60_000 / bpm;
  const spans: ChordSpan[] = [];
  let beat = 0;
  for (let round = 0; round < repeat; round++) {
    for (const bar of bars) {
      for (const { chord, share } of bar) {
        const startMs = beat * beatMs;
        beat += share * beatsPerBar;
        const before = spans.at(-1);
        if (before && sameChord(before.chord, chord)) before.endMs = beat * beatMs;
        else spans.push({ startMs, endMs: beat * beatMs, chord, confidence: 1 });
      }
    }
  }
  const beats = Math.round(beat);
  return {
    version: 1,
    durationMs: beats * beatMs,
    bpm,
    beatsMs: Array.from({ length: beats }, (_, i) => i * beatMs),
    key,
    spans,
  };
}

/* Fixing chords */

/** Puts another chord at `index`, or everywhere the same chord was heard. A chord someone chose is no longer a guess. */
export function correctChord(timeline: Timeline, index: number, chord: Chord | null, everywhere: boolean): Timeline {
  const wrong = timeline.spans[index]?.chord;
  if (wrong === undefined) return timeline;
  return {
    ...timeline,
    spans: timeline.spans.map((s, i) =>
      i === index || (everywhere && sameChord(s.chord, wrong)) ? { ...s, chord, confidence: 1 } : s,
    ),
  };
}

/** The chords a song uses, most played first. */
export function chordsUsed(timeline: Timeline): Chord[] {
  const found: { chord: Chord; ms: number }[] = [];
  for (const { chord, startMs, endMs } of timeline.spans) {
    if (!chord) continue;
    const known = found.find((f) => sameChord(f.chord, chord));
    if (known) known.ms += endMs - startMs;
    else found.push({ chord, ms: endMs - startMs });
  }
  return found.sort((a, b) => b.ms - a.ms).map((f) => f.chord);
}

/* Finding the place */

/** The chord sounding at `ms`: the last one that has started. -1 before the first. */
export function spanAt(spans: readonly ChordSpan[], ms: number): number {
  let low = 0;
  let high = spans.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (spans[mid].startMs <= ms) low = mid + 1;
    else high = mid;
  }
  return low - 1;
}

/** The next place the player has to change chord. -1 when the song has no more changes. */
export function nextChange(spans: readonly ChordSpan[], index: number): number {
  const now = spans[index]?.chord ?? null;
  return spans.findIndex((s, i) => i > index && s.chord !== null && !sameChord(s.chord, now));
}

/** Beats as evenly as the song allows: its own where it has them, otherwise a steady pulse to lay the chords out on. */
export function beatGrid(timeline: Timeline): number[] {
  if (timeline.beatsMs.length > 1) return timeline.beatsMs;
  const step = timeline.bpm ? 60_000 / timeline.bpm : 600;
  return Array.from({ length: Math.max(2, Math.ceil(timeline.durationMs / step)) }, (_, i) => i * step);
}

/** Where `ms` falls on the grid, in beats, with the first beat at 0. Carries on evenly past both ends. */
export function beatAt(grid: readonly number[], ms: number): number {
  let i = 0;
  let high = grid.length - 2;
  while (i < high) {
    const mid = (i + high + 1) >> 1;
    if (grid[mid] <= ms) i = mid;
    else high = mid - 1;
  }
  return i + (ms - grid[i]) / (grid[i + 1] - grid[i]);
}

/* Loops */

export interface Loop {
  startMs: number;
  endMs: number;
}

/** From the start of one chord to the end of another, whichever was picked first. */
export function loopBetween(spans: readonly ChordSpan[], a: number, b: number): Loop {
  return { startMs: spans[Math.min(a, b)].startMs, endMs: spans[Math.max(a, b)].endMs };
}

/** Where playback is after running on for `ms`, once the loop has folded it back. */
export function foldLoop(ms: number, loop: Loop | null): number {
  if (!loop || ms < loop.endMs) return ms;
  return loop.startMs + ((ms - loop.startMs) % (loop.endMs - loop.startMs));
}
