import { describe, expect, it } from "vitest";
import { HIT_SONGS, meterOfHit, partOfHit, styleOfHit } from "@/features/songs/hits";
import { chordTones } from "@/lib/chords/theory";

/** Major includes the flat seventh, which rock borrows all the time. */
const SCALES = { major: [0, 2, 4, 5, 7, 9, 10, 11], minor: [0, 2, 3, 5, 7, 8, 10] };

describe("popular songs", () => {
  it("have an artist, a style, a meter and their own id", () => {
    expect(new Set(HIT_SONGS.map((s) => s.id)).size).toBe(HIT_SONGS.length);
    for (const s of HIT_SONGS) {
      expect(s.id).toMatch(/^hit-[a-z0-9-]+$/);
      expect(s.artist, s.title).not.toBe("");
      expect(styleOfHit(s.id), s.title).not.toBeNull();
      expect(meterOfHit(s.id), s.title).not.toBeNull();
    }
    expect(partOfHit("hit-johnny-b-goode")).toBeNull();
  });

  it("last long enough to practise and leave no gaps", () => {
    for (const { title, timeline } of HIT_SONGS) {
      expect(timeline.durationMs, title).toBeGreaterThan(25_000);
      expect(timeline.durationMs, title).toBeLessThan(120_000);
      expect(timeline.spans.at(-1)!.endMs, title).toBeCloseTo(timeline.durationMs, 3);
      timeline.spans.slice(1).forEach((s, i) => expect(s.startMs, title).toBeCloseTo(timeline.spans[i].endMs, 3));
    }
  });

  it("mostly stay in the key they name, which catches a wrong key or a slip in a chord", () => {
    for (const { title, timeline } of HIT_SONGS) {
      const { root, mode } = timeline.key!;
      const scale = new Set(SCALES[mode].map((n) => (n + root) % 12));
      const roots = timeline.spans.map((s) => s.chord!.root);
      const inside = roots.filter((r) => scale.has(r)).length / roots.length;
      expect(inside, title).toBeGreaterThanOrEqual(0.7);
      expect(timeline.spans.some((s) => chordTones(s.chord!).includes(root)), title).toBe(true);
    }
  });
});
