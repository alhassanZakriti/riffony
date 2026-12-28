import type { ChordSpan } from "@/lib/chords/types";
import { sameChord } from "./vocabulary";

/** Anything shorter is a slip rather than a chord. */
const MIN_SPAN_MS = 300;
/** How far a change may move to land on a beat, in beats and in milliseconds. */
const SNAP_BEATS = 0.35;
const SNAP_MS = 180;

const lengthOf = (span: ChordSpan) => span.endMs - span.startMs;

/** Joins neighbours that hold the same chord, weighing their confidence by length. */
export function joinSpans(spans: ChordSpan[]): ChordSpan[] {
  const out: ChordSpan[] = [];
  for (const span of spans) {
    const last = out.at(-1);
    if (lengthOf(span) <= 0) continue;
    if (!last || !sameChord(last.chord, span.chord)) {
      out.push({ ...span });
      continue;
    }
    const total = lengthOf(last) + lengthOf(span);
    last.confidence = (last.confidence * lengthOf(last) + span.confidence * lengthOf(span)) / total;
    last.endMs = span.endMs;
  }
  return out;
}

/** Gives the time of each slip to the neighbours, shortest slip first. */
export function dropSlips(spans: ChordSpan[], minMs = MIN_SPAN_MS): ChordSpan[] {
  let out = joinSpans(spans);
  while (out.length > 1) {
    const at = out.reduce((least, span, i) => (lengthOf(span) < lengthOf(out[least]) ? i : least), 0);
    const slip = out[at];
    if (lengthOf(slip) >= minMs) break;
    const before = out[at - 1];
    const after = out[at + 1];
    const middle = !before ? slip.startMs : !after ? slip.endMs : (slip.startMs + slip.endMs) / 2;
    if (before) before.endMs = middle;
    if (after) after.startMs = middle;
    out.splice(at, 1);
    out = joinSpans(out);
  }
  return out;
}

/** Moves each change to the nearest beat when one is close. */
export function snapToBeats(spans: ChordSpan[], beatsMs: number[]): ChordSpan[] {
  if (beatsMs.length < 2) return spans;
  const period = (beatsMs[beatsMs.length - 1] - beatsMs[0]) / (beatsMs.length - 1);
  const reach = Math.min(SNAP_MS, SNAP_BEATS * period);
  let next = 0;
  const snap = (ms: number) => {
    while (next < beatsMs.length - 1 && beatsMs[next + 1] <= ms) next++;
    const near = [beatsMs[next], beatsMs[next + 1] ?? Infinity];
    const beat = Math.abs(near[0] - ms) <= Math.abs(near[1] - ms) ? near[0] : near[1];
    return Math.abs(beat - ms) <= reach ? beat : ms;
  };
  const out = spans.map((span) => ({ ...span }));
  for (let i = 1; i < out.length; i++) out[i].startMs = out[i - 1].endMs = snap(out[i].startMs);
  return joinSpans(out);
}

/** The spans as the page gets them: on the beat, without slips, in whole milliseconds, over the whole song. */
export function tidySpans(spans: ChordSpan[], beatsMs: number[], durationMs: number): ChordSpan[] {
  const tidy = dropSlips(snapToBeats(dropSlips(spans), beatsMs)).map((span) => ({
    ...span,
    startMs: Math.round(span.startMs),
    endMs: Math.round(span.endMs),
    confidence: Math.min(1, Math.max(0, span.confidence)),
  }));
  if (!tidy.length) return durationMs > 0 ? [{ startMs: 0, endMs: durationMs, chord: null, confidence: 1 }] : [];
  tidy[0].startMs = 0;
  tidy[tidy.length - 1].endMs = durationMs;
  return tidy;
}
