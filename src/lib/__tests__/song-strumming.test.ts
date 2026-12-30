import { describe, expect, it } from "vitest";
import { meterOfSong } from "@/features/songs/catalog";
import { HIT_SONGS } from "@/features/songs/hits";
import { STARTER_SONGS } from "@/features/songs/starters";
import { bandHits, barMarks, bassNote, countsOf, grooveFor, guitarNotes, stepAt } from "@/features/songs/strumming";
import { readBars, timelineFromBars } from "@/features/songs/timeline";
import { pluck } from "@/lib/audio/band";
import { CHORD_FORMULAS, mod12, parseChord } from "@/lib/chords/theory";
import { type Chord, QUALITIES } from "@/lib/chords/types";

const four = { name: "4/4", beats: 4 };
const write = (text: string, bpm = 60, beatsPerBar = 4) => {
  const read = readBars(text);
  if ("unknown" in read) throw new Error(read.unknown);
  return timelineFromBars(read.bars, { bpm, beatsPerBar });
};

describe("strumming", () => {
  it("gives every shared song a pattern that fits its bar, with ups only where the hand is coming up", () => {
    for (const song of [...HIT_SONGS, ...STARTER_SONGS]) {
      const groove = grooveFor(song.title, meterOfSong(song)!, song.timeline.bpm);
      expect(groove.strum, song.title).toMatch(/^[DUX-]+$/);
      expect(groove.strum.length % groove.beats, song.title).toBe(0);
      if (groove.strum.length / groove.beats !== 3)
        Array.from(groove.strum).forEach((m, i) => m === "U" && expect(i % 2, song.title).toBe(1));
      const hits = bandHits(song.timeline, groove, 0, song.timeline.durationMs, true);
      expect(hits.every((h) => h.ms >= 0 && h.ms < song.timeline.durationMs), song.title).toBe(true);
      expect(hits.every((h) => h.part === "drum" || h.holdMs > 0), song.title).toBe(true);
      // Every chord is heard from the guitar and from the bass.
      for (const span of song.timeline.spans)
        for (const part of ["strum", "bass"])
          expect(hits.some((h) => h.part === part && h.ms >= span.startMs - 1 && h.ms < span.endMs), `${song.title} ${part}`).toBe(true);
    }
  });

  it("uses a song's own pattern, whoever publishes it, and an easy one otherwise", () => {
    expect(grooveFor("Creep", four, 92).own).toBe(true);
    expect(grooveFor("Something New", four, 120)).toMatchObject({ strum: "D-DU-UDU", own: false });
    expect(grooveFor("Something New", { name: "3/4", beats: 3 }, 120).strum).toHaveLength(6);
    expect(grooveFor("Creep", { name: "3/4", beats: 3 }, 92).own).toBe(false);
  });

  it("counts every step", () => {
    expect(countsOf(grooveFor("x", four, 120)).join(" ")).toBe("1 & 2 & 3 & 4 &");
    expect(countsOf(grooveFor("x", four, 60)).slice(0, 5).join(" ")).toBe("1 e & a 2");
    expect(countsOf(grooveFor("x", { name: "6/8", beats: 2 }, 60)).join(" ")).toBe("1 2 3 4 5 6");
  });

  it("strums where a chord changes, even if the pattern rests there, and not where there is no chord", () => {
    const groove = grooveFor("x", four, 120);
    expect(barMarks(write("G", 120), groove, 0).join("")).toBe("D-DU-UDU");
    expect(barMarks(write("G C | G", 120), groove, 0).join("")).toBe("D-DUDUDU");
    expect(barMarks(write("N.C. | G", 120), groove, 0).join("")).toBe("--------");
    expect(bandHits(write("N.C. | G", 120), groove, 0, 2000, true).some((h) => h.part !== "drum")).toBe(false);
  });

  it("lets a strum ring through the rests, up to the next one", () => {
    const strums = bandHits(write("G", 60), grooveFor("x", four, 120), 0, 4000, false);
    expect(strums.map((h) => h.ms)).toEqual([0, 1000, 1500, 2500, 3000, 3500]);
    expect(strums.map((h) => h.part === "strum" && h.holdMs)).toEqual([1000, 500, 1000, 500, 500, 500]);
  });

  it("follows the song, late steps of a swung bar included", () => {
    const song = write("A | A", 60);
    const straight = grooveFor("x", four, 120);
    expect(stepAt(song, straight, 0)).toEqual({ bar: 0, step: 0 });
    expect(stepAt(song, straight, 4500)).toEqual({ bar: 1, step: 1 });
    const swung = grooveFor("Hound Dog", four, 60);
    expect(stepAt(song, swung, 600).step).toBe(0);
    expect(stepAt(song, swung, 670).step).toBe(1);
  });

  it("plays the right notes for every chord", () => {
    for (let root = 0; root < 12; root++)
      for (const quality of QUALITIES) {
        const chord: Chord = { root, quality };
        const tones = CHORD_FORMULAS[quality].intervals.map((i) => mod12(root + i));
        const notes = guitarNotes(chord);
        const name = `${root} ${quality}`;
        expect(mod12(notes[0]), name).toBe(root);
        expect(notes.length, name).toBeGreaterThanOrEqual(quality === "5" ? 3 : 4);
        expect(notes.every((n, i) => tones.includes(mod12(n)) && (i === 0 || n > notes[i - 1])), name).toBe(true);
        for (const i of CHORD_FORMULAS[quality].essential) expect(notes.map(mod12), name).toContain(mod12(root + i));
        for (const step of ["root", "third", "fifth"] as const) expect(tones, name).toContain(mod12(bassNote(chord, step)));
      }
    const open: Record<string, number[]> = {
      C: [48, 52, 55, 60, 64], G: [43, 47, 50, 55, 59, 67], E: [40, 47, 52, 56, 59, 64], Am: [45, 52, 57, 60, 64], D: [50, 57, 62, 66],
    };
    for (const [name, notes] of Object.entries(open)) expect(guitarNotes(parseChord(name)!), name).toEqual(notes);
    const slash = parseChord("D/F#")!;
    expect([mod12(guitarNotes(slash)[0]), mod12(bassNote(slash, "root"))]).toEqual([6, 6]);
  });

  it("tunes its strings", () => {
    const rate = 48_000;
    for (let midi = 40; midi <= 68; midi++) {
      const samples = pluck(midi, rate, 0.6);
      const frequency = 440 * 2 ** ((midi - 69) / 12);
      // How far the wave has turned against a steady one, between two moments a tenth of a second apart.
      const turn = (from: number) => {
        let re = 0;
        let im = 0;
        for (let n = from; n < from + 6000; n++) {
          const window = 1 - Math.cos((2 * Math.PI * (n - from)) / 6000);
          const angle = (2 * Math.PI * frequency * n) / rate;
          re += samples[n] * window * Math.cos(angle);
          im += samples[n] * window * Math.sin(angle);
        }
        return Math.atan2(im, re);
      };
      let slip = turn(9600) - turn(4800);
      slip -= 2 * Math.PI * Math.round(slip / (2 * Math.PI));
      const cents = 1200 * Math.log2(1 - slip / (2 * Math.PI) / 0.1 / frequency);
      expect(Math.abs(cents), `string ${midi}`).toBeLessThan(5);
    }
  });
});
