import { applyRecalls, masteryScore } from "@/features/fretboard/engine/mastery";
import { midiAtPosition } from "@/features/fretboard/engine/note-calculator";
import { ALL_STRINGS } from "@/features/fretboard/engine/tuning";
import { positionKey, type FretPosition, type GuitarString, type PositionMastery } from "@/features/fretboard/types";
import { composeScore } from "@/lib/scoring/compose";
import { NATURAL_PITCH_CLASSES } from "@/lib/music/notes";
import type { ScoreResult, Tier } from "@/types";
import { clamp01, mean, round } from "@/lib/utils";

export type OpenMidi = readonly [number, number, number, number, number, number];

export interface RunTier {
  /** Tempo at the start. It climbs by SPEED_UP over the run. */
  bpm: number;
  /** Beats between gates, give or take one so a run covers the whole neck. */
  gap: number;
  /** Beats before a gate that its note is called. The beats before that are for sparks. */
  callBeats: number;
  naturalsOnly: boolean;
  /** Note names are written on the gate before you reach it. */
  namesShown: boolean;
  /** Bars across some strings that end your streak. */
  bars: boolean;
  hint: string;
}

export const RUN_TIERS: Record<Tier, RunTier> = {
  0: { bpm: 92, gap: 8, callBeats: 5, naturalsOnly: true, namesShown: true, bars: false, hint: "Every string shows its note, so you can learn the neck as you fly." },
  1: { bpm: 92, gap: 8, callBeats: 5, naturalsOnly: true, namesShown: false, bars: true, hint: "No names on the strings, natural notes only, and red bars to dodge." },
  2: { bpm: 102, gap: 7, callBeats: 4, naturalsOnly: false, namesShown: false, bars: true, hint: "Sharps and flats join in, and you get less time for each." },
  3: { bpm: 116, gap: 7, callBeats: 4, naturalsOnly: false, namesShown: false, bars: true, hint: "Every note, with barely two seconds to find it." },
};

/** The last beat is played this much faster than the first. */
export const SPEED_UP = 1.2;
export const LEAD_IN_BEATS = 10;

/** Six lanes, low E on the left as on a chord chart. */
export const LANES: readonly GuitarString[] = ALL_STRINGS;

export interface Gate {
  beat: number;
  fret: number;
  pitchClass: number;
  /** Every string holding the called note at this fret. Any of them is right. */
  answers: GuitarString[];
}

export interface GateResult {
  gate: Gate;
  string: GuitarString;
  correct: boolean;
  /** Call to arriving on the right string. Null when already there, or wrong. */
  reactionMs: number | null;
  /** Share of the available time used, 0–1. */
  timeUsed: number;
}

/** You fly from the body to the nut: fret 12 at beat 0, down to 1, then 12 again an octave on. */
export const fretAtBeat = (beat: number) => 12 - (((beat % 12) + 12) % 12);

const pitchClassAt = (string: GuitarString, fret: number, openMidi: OpenMidi) => midiAtPosition(string, fret, openMidi) % 12;

export function answersFor(pitchClass: number, fret: number, openMidi: OpenMidi) {
  return ALL_STRINGS.filter((s) => pitchClassAt(s, fret, openMidi) === pitchClass);
}

export function buildCourse({
  tier,
  gates,
  openMidi,
  mastery = {},
  rng = Math.random,
}: {
  tier: Tier;
  gates: number;
  openMidi: OpenMidi;
  mastery?: Record<string, PositionMastery>;
  rng?: () => number;
}): Gate[] {
  const cfg = RUN_TIERS[tier];
  const course: Gate[] = [];
  const visits: Record<number, number> = {};
  let beat = LEAD_IN_BEATS;
  let previous: GuitarString | null = null;

  while (course.length < gates) {
    const fret = fretAtBeat(beat);
    const candidates = ALL_STRINGS.filter(
      (s) => !cfg.naturalsOnly || NATURAL_PITCH_CLASSES.includes(pitchClassAt(s, fret, openMidi)),
    );
    if (candidates.length === 0) {
      beat += 1;
      continue;
    }
    // Weak spots come up more often, and the same string twice running is unlikely.
    const weights = candidates.map((s) => {
      const known = mastery[positionKey({ string: s, fret })];
      return (known ? 1.2 - masteryScore(known) : 1) * (s === previous ? 0.15 : 1);
    });
    let roll = rng() * weights.reduce((a, b) => a + b, 0);
    let choice = candidates[candidates.length - 1];
    for (let i = 0; i < candidates.length; i++) {
      roll -= weights[i];
      if (roll < 0) {
        choice = candidates[i];
        break;
      }
    }
    const pitchClass = pitchClassAt(choice, fret, openMidi);
    course.push({ beat, fret, pitchClass, answers: answersFor(pitchClass, fret, openMidi) });
    previous = choice;
    visits[fret] = (visits[fret] ?? 0) + 1;
    // Land on whichever nearby fret has come up least; a tie is settled at random.
    const ranked = [-1, 0, 1].map((d) => {
      const next = beat + cfg.gap + d;
      return { next, rank: (visits[fretAtBeat(next)] ?? 0) + rng() * 0.9 };
    });
    beat = ranked.sort((a, b) => a.rank - b.rank)[0].next;
  }
  return course;
}

export function judgeGate(
  gate: Gate,
  string: GuitarString,
  timing: { calledAt: number; arrivedAt: number; crossedAt: number },
): GateResult {
  const correct = gate.answers.includes(string);
  const available = Math.max(1, timing.crossedAt - timing.calledAt);
  const moved = timing.arrivedAt > timing.calledAt;
  const taken = moved ? timing.arrivedAt - timing.calledAt : 0;
  return {
    gate,
    string,
    correct,
    reactionMs: correct && moved ? taken : null,
    timeUsed: clamp01(taken / available),
  };
}

export function longestRun(results: GateResult[]) {
  let best = 0;
  let run = 0;
  for (const r of results) {
    run = r.correct ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

export function scoreRun(results: GateResult[]): ScoreResult {
  const total = results.length || 1;
  const right = results.filter((r) => r.correct);
  const best = longestRun(results);
  const used = mean(right.map((r) => r.timeUsed));
  return composeScore([
    {
      id: "accuracy",
      label: "Right string",
      value: right.length / total,
      weight: 70,
      detail: `You flew through ${right.length} of ${results.length} called notes.`,
    },
    {
      id: "speed",
      label: "Early decisions",
      // The last fifth of the gap is reflex, not recall, so full credit does not need an instant move.
      value: right.reduce((s, r) => s + clamp01((1 - r.timeUsed) / 0.8), 0) / total,
      weight: 15,
      detail: right.length
        ? `You used ${round(used * 100)}% of the time you had. A fifth or less earns full credit.`
        : "Counts only for notes you got right.",
    },
    {
      id: "streak",
      label: "Longest run",
      value: best / total,
      weight: 15,
      detail: `${best} right in a row.`,
    },
  ]);
}

/**
 * Runs count toward fretboard knowledge only when the names were hidden. Being right without
 * steering proves nothing, since the pick may just have been there, so it is left out.
 */
export function applyRun(map: Record<string, PositionMastery>, results: GateResult[], tier: Tier) {
  if (RUN_TIERS[tier].namesShown) return map;
  return results.reduce((next, r) => {
    if (r.correct && r.reactionMs === null) return next;
    const position: FretPosition = { string: r.correct ? r.string : r.gate.answers[0], fret: r.gate.fret };
    return applyRecalls(next, [position], r.correct, r.reactionMs);
  }, map);
}

/** Converts between beats and seconds for a run whose tempo climbs steadily to the end. */
export function runClock(bpm: number, beats: number) {
  const first = 60 / bpm;
  const slope = (first / SPEED_UP - first) / beats;
  return {
    timeAt: (beat: number) => first * beat + (slope * beat * beat) / 2,
    beatAt: (seconds: number) => {
      const inside = first * first + 2 * slope * seconds;
      // Past the point where the climb would turn back, hold the last speed.
      return inside <= 0 ? beats : (Math.sqrt(inside) - first) / slope;
    },
  };
}

export interface FlightItem {
  beat: number;
  kind: "spark" | "bar";
  /** Strings it sits on: one for a spark, several for a bar. */
  strings: GuitarString[];
}

/**
 * Fills the beats between a gate and the next call. Sparks trace a path you can follow one string
 * at a time, and a bar only ever blocks strings beside that path.
 */
export function buildFlight(course: Gate[], tier: Tier, rng: () => number = Math.random): FlightItem[] {
  const { callBeats, bars } = RUN_TIERS[tier];
  const items: FlightItem[] = [];
  const pick = (n: number) => Math.min(n - 1, Math.floor(rng() * n));

  course.forEach((gate, i) => {
    const previous = course[i - 1];
    const from = previous ? previous.beat + 1 : 3;
    const to = gate.beat - callBeats - 0.5;
    const steps = Math.floor((to - from) * 2) + 1;
    if (steps < 1) return;

    const near = previous ? LANES.indexOf(previous.answers[0]) : 2;
    let lane = Math.min(5, Math.max(0, near + pick(5) - 2));
    const barAt = bars && steps >= 3 ? 1 + pick(steps - 1) : -1;
    for (let k = 0; k < steps; k++) {
      const beat = from + k / 2;
      if (k > 0 && k % 2 === 0) {
        const step = rng() < 0.5 ? -1 : 1;
        lane += lane + step < 0 || lane + step > 5 ? -step : step;
      }
      items.push({ beat, kind: "spark", strings: [LANES[lane]] });
      if (k !== barAt) continue;
      const right = LANES.slice(lane + 1, lane + 4);
      const left = LANES.slice(Math.max(0, lane - 3), lane);
      const blocked = left.length > right.length || (left.length === right.length && rng() < 0.5) ? left : right;
      items.push({ beat, kind: "bar", strings: [...blocked] });
    }
  });
  return items;
}

/** Points grow with the streak: this is what each one is multiplied by. */
export const multiplier = (streak: number) => (streak >= 9 ? 4 : streak >= 5 ? 3 : streak >= 2 ? 2 : 1);
export const NOTE_POINTS = 100;
export const SPARK_POINTS = 10;
