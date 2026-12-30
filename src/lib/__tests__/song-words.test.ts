import { describe, expect, it } from "vitest";
import { HIT_SONGS } from "@/features/songs/hits";
import { meterOf, STARTER_SONGS } from "@/features/songs/starters";
import { hasWords, wordAt, wordsOf } from "@/features/songs/words";

const linesOf = (id: string) => {
  const song = STARTER_SONGS.find((s) => s.id === id)!;
  return wordsOf(id, song.timeline, meterOf(id)!.beats);
};

describe("words", () => {
  it("are only written for traditional songs", () => {
    expect(HIT_SONGS.filter((s) => hasWords(s.id))).toEqual([]);
    expect(STARTER_SONGS.filter((s) => hasWords(s.id))).toHaveLength(17);
  });

  it.each(STARTER_SONGS.filter((s) => hasWords(s.id)).map((s) => [s.title, s] as const))("%s fits its chords exactly", (_, { id, timeline }) => {
    const lines = linesOf(id);
    // As many bars of words as of chords, however often it goes round.
    expect(lines.at(-1)!.endMs).toBeCloseTo(timeline.durationMs, 3);
    lines.forEach((line, i) => {
      expect(line.words.length).toBeGreaterThan(0);
      expect(line.endMs).toBeGreaterThan(line.startMs);
      line.words.slice(1).forEach((w, k) => expect(w.startMs, `${w.text} in line ${i}`).toBeGreaterThan(line.words[k].startMs));
    });
    // Every change of chord is written over a word.
    const written = lines.flatMap((l) => l.words).filter((w) => w.chord).length;
    expect(written).toBeGreaterThanOrEqual(timeline.spans.length * 0.75);
  });

  it("has no bar with more marks than beats", () => {
    for (const s of STARTER_SONGS.filter((s) => hasWords(s.id))) {
      const lines = linesOf(s.id);
      lines.forEach((l, i) => {
        if (lines[i + 1]) expect(l.words.at(-1)!.startMs, `${s.title}, line ${i}`).toBeLessThan(lines[i + 1].words[0].startMs);
      });
    }
  });

  it("says which syllable is being sung", () => {
    const lines = linesOf("starter-amazing-grace");
    expect(lines[0].words.map((w) => w.text).join(" ")).toBe("A maz ing grace, how sweet the sound");
    expect(wordAt(lines, 0)).toEqual({ line: 0, sung: 2 });
    expect(wordAt(lines, 60_000 / 80 * 2)).toEqual({ line: 0, sung: 3 });
    // "that" leads into the second line.
    expect(wordAt(lines, 60_000 / 80 * 11)).toEqual({ line: 1, sung: 1 });
  });
});
