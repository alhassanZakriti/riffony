import { describe, expect, it } from "vitest";
import {
  answersFor, applyRun, buildCourse, buildFlight, fretAtBeat, judgeGate, LANES, longestRun, multiplier, runClock, RUN_TIERS, SPEED_UP, scoreRun, type GateResult,
} from "@/features/neck-run/course";
import { midiAtPosition } from "@/features/fretboard/engine/note-calculator";
import { NATURAL_PITCH_CLASSES } from "@/lib/music/notes";
import type { Tier } from "@/types";

const E_STD = [40, 45, 50, 55, 59, 64] as const;

function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

describe("neck run", () => {
  it("passes frets 12 down to 1, then starts the next octave", () => {
    expect([0, 1, 11, 12, 13].map(fretAtBeat)).toEqual([12, 11, 1, 12, 11]);
  });

  it("accepts either E string at the 12th fret", () => {
    expect(answersFor(4, 12, E_STD)).toEqual([6, 1]);
  });

  for (const tier of [0, 1, 2, 3] as Tier[]) {
    it(`tier ${tier}: every called note exists at its fret, on time`, () => {
      const cfg = RUN_TIERS[tier];
      const course = buildCourse({ tier, gates: 200, openMidi: E_STD, rng: seeded(7 + tier) });
      expect(course).toHaveLength(200);
      course.forEach((g, i) => {
        expect(g.fret).toBe(fretAtBeat(g.beat));
        expect(g.answers.length).toBeGreaterThan(0);
        for (const s of g.answers) expect(midiAtPosition(s, g.fret, E_STD) % 12).toBe(g.pitchClass);
        if (cfg.naturalsOnly) expect(NATURAL_PITCH_CLASSES).toContain(g.pitchClass);
        if (i) expect(g.beat - course[i - 1].beat).toBeGreaterThanOrEqual(cfg.gap - 1);
      });
      expect(new Set(course.flatMap((g) => g.answers)).size).toBe(6);
      // A single run has to travel the neck, not circle the same few frets.
      for (let seed = 1; seed <= 30; seed++) {
        const run = buildCourse({ tier, gates: 20, openMidi: E_STD, rng: seeded(seed * 7919) });
        expect(new Set(run.map((g) => g.fret)).size).toBeGreaterThanOrEqual(5);
      }
    });
  }

  for (const tier of [0, 1, 2, 3] as Tier[]) {
    it(`tier ${tier}: the sparks can all be caught without touching a bar`, () => {
      const course = buildCourse({ tier, gates: 100, openMidi: E_STD, rng: seeded(3) });
      const items = buildFlight(course, tier, seeded(11));
      const sparks = items.filter((i) => i.kind === "spark");
      const bars = items.filter((i) => i.kind === "bar");
      expect(sparks.length).toBeGreaterThan(100);
      expect(bars.length > 0).toBe(RUN_TIERS[tier].bars);
      sparks.forEach((s, i) => {
        const next = sparks[i + 1];
        if (next && next.beat - s.beat === 0.5)
          expect(Math.abs(LANES.indexOf(next.strings[0]) - LANES.indexOf(s.strings[0]))).toBeLessThanOrEqual(1);
      });
      for (const bar of bars) {
        const spark = sparks.find((s) => s.beat === bar.beat)!;
        expect(bar.strings.length).toBeGreaterThan(0);
        expect(bar.strings).not.toContain(spark.strings[0]);
      }
      // Nothing gets in the way once a note has been called.
      for (const g of course)
        for (const item of items)
          expect(item.beat > g.beat - RUN_TIERS[tier].callBeats && item.beat <= g.beat).toBe(false);
    });
  }

  it("speeds up steadily and converts both ways", () => {
    const clock = runClock(100, 160);
    for (const beat of [0, 1, 40.5, 160]) expect(clock.beatAt(clock.timeAt(beat))).toBeCloseTo(beat, 6);
    const start = clock.timeAt(0.01) / 0.01;
    const end = (clock.timeAt(160) - clock.timeAt(159.99)) / 0.01;
    expect(start / end).toBeCloseTo(SPEED_UP, 2);
  });

  it("raises the multiplier with the streak", () => {
    expect([0, 1, 2, 4, 5, 8, 9, 30].map(multiplier)).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
  });

  const gate = { beat: 8, fret: 5, pitchClass: 9, answers: [6 as const, 1 as const] };
  const at = (string: 1 | 3 | 6, arrivedAt: number) => judgeGate(gate, string, { calledAt: 1000, arrivedAt, crossedAt: 5000 });

  it("times a move from the call, and ignores one made before it", () => {
    expect(at(6, 1800)).toMatchObject({ correct: true, reactionMs: 800, timeUsed: 0.2 });
    expect(at(1, 500)).toMatchObject({ correct: true, reactionMs: null, timeUsed: 0 });
    expect(at(3, 1800)).toMatchObject({ correct: false, reactionMs: null });
  });

  it("scores a fast perfect run 100 and an all-wrong run 0", () => {
    const good: GateResult[] = Array(5).fill(at(6, 1800));
    const bad: GateResult[] = Array(5).fill(at(3, 1800));
    expect(scoreRun(good).score).toBe(100);
    expect(scoreRun(bad).score).toBe(0);
    expect(longestRun([...good, ...bad, good[0]])).toBe(5);
    expect(scoreRun([]).score).toBe(0);
  });

  it("only teaches mastery when names were hidden", () => {
    const run = [at(6, 1800), at(3, 1800)];
    expect(applyRun({}, run, 0)).toEqual({});
    const map = applyRun({}, run, 1);
    expect(applyRun({}, [at(1, 500)], 1)).toEqual({});
    expect(map["6-5"]).toMatchObject({ attempts: 2, correct: 1, incorrect: 1 });
  });
});
