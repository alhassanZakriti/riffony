import { beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  });
});

import { highestUnlockedTier } from "@/features/gamification/tiers";
import { analyzeTempo } from "@/lib/scoring/tempo";
import { blankProgress, useAppStore } from "@/lib/store";
import { keepScore, saveKeptScore, timingTestSession } from "@/lib/store/pending-score";

const beats = Array.from({ length: 8 }, (_, i) => ({ time: 1000 + i * 600, segment: 0 }));
const draft = timingTestSession(
  analyzeTempo(beats, beats.map((b, i) => ({ ...b, time: b.time + (i % 2 ? 20 : -10) })), 600),
  100,
  Date.parse("2026-12-27T12:00:00Z"),
  7200,
);

describe("saving the homepage score", () => {
  beforeEach(() => {
    localStorage.removeItem("riffony-pending-score");
    useAppStore.setState(blankProgress());
  });

  it("adds it to the account once, with the milliseconds people saw", () => {
    keepScore(draft);
    expect(saveKeptScore()?.avgReactionMs).toBe(15);
    expect(saveKeptScore()).toBeNull();
    const { sessions } = useAppStore.getState();
    expect(sessions).toHaveLength(1);
    expect(sessions[0]).toMatchObject({ exercise: "tempo-test", avgReactionMs: 15, accuracy: 1 });
  });

  it("drops a score nobody claimed in time, and anything malformed", () => {
    keepScore(draft, Date.now() - 2 * 60 * 60_000);
    expect(saveKeptScore()).toBeNull();
    localStorage.setItem("riffony-pending-score", "{oops");
    expect(saveKeptScore()).toBeNull();
    expect(useAppStore.getState().sessions).toEqual([]);
  });

  it("does not open Tempo levels", () => {
    for (let i = 0; i < 3; i++) {
      keepScore(draft);
      saveKeptScore();
    }
    expect(useAppStore.getState().sessions[0].score).toBeGreaterThanOrEqual(80);
    expect(highestUnlockedTier(useAppStore.getState().sessions, "tempo")).toBe(0);
  });
});
