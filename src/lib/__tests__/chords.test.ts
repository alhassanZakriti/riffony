import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ChordDiagram } from "@/components/chords/chord-diagram";
import { PianoDiagram } from "@/components/chords/piano-diagram";
import { TUNINGS } from "@/features/fretboard/engine/tuning";
import guitar from "@/lib/chords/data/guitar.json";
import ukulele from "@/lib/chords/data/ukulele.json";
import { MAX_SHAPES, PIANO_HIGH, PIANO_LOW, pianoNotes, shapesFor, STANDARD_TUNINGS, suggestShapes } from "@/lib/chords/shapes";
import {
  accidentalsForKey,
  bestCapo,
  CHORD_FORMULAS,
  chordName,
  chordNoteNames,
  chordTones,
  mod12,
  needsBarre,
  parseChord,
  simplify,
  spokenChordName,
  transpose,
  transposeTimeline,
} from "@/lib/chords/theory";
import { QUALITIES, type Chord, type FrettedId, type Shape, type Timeline } from "@/lib/chords/types";

const ROOTS = Array.from({ length: 12 }, (_, i) => i);
const ALL: Chord[] = QUALITIES.flatMap((quality) => ROOTS.map((root) => ({ root, quality })));

const chord = (text: string) => {
  const parsed = parseChord(text);
  if (!parsed) throw new Error(`Cannot read ${text}`);
  return parsed;
};
const names = (text: string) => text.split(" ").map(chord);
const box = (shape: Shape) => shape.frets.map((f) => (f === null ? "x" : f.toString(36))).join("");
const struck = (shape: Shape, open: readonly number[], skip?: number) =>
  shape.frets.flatMap((f, i) => (f === null || i === skip ? [] : [open[i] + f]));
const heard = (shape: Shape, open: readonly number[], skip?: number) => new Set(struck(shape, open, skip).map(mod12));

/** One hand can hold it: four fingers over four frets, and no open or lower string under a barre. */
function expectPlayable(shape: Shape, label: string) {
  const fingers = shape.fingers!;
  const held = shape.frets.filter((f): f is number => !!f);
  if (held.length) expect(Math.max(...held) - Math.min(...held), label).toBeLessThanOrEqual(3);
  shape.frets.forEach((fret, i) => {
    expect(fingers[i] > 0, label).toBe(!!fret);
    expect(fingers[i], label).toBeLessThanOrEqual(4);
    shape.frets.forEach((other, j) => {
      if (!fret || !other || j <= i) return;
      if (fingers[i] === fingers[j]) {
        expect(other, label).toBe(fret);
        expect(shape.barres, label).toContain(fret);
        for (const f of shape.frets.slice(i, j)) if (f !== null) expect(f, label).toBeGreaterThanOrEqual(fret);
      } else if (fret !== other) expect(fingers[i] < fingers[j], label).toBe(fret < other);
    });
  });
}

describe("chord names", () => {
  it("reads back every name it writes, in sharps and flats", () => {
    for (const c of ALL)
      for (const preference of ["sharps", "flats"] as const) {
        expect(parseChord(chordName(c, preference)), chordName(c, preference)).toEqual(c);
        for (const bass of ROOTS) {
          if (bass === c.root) continue;
          const slash = { ...c, bass };
          expect(parseChord(chordName(slash, preference)), chordName(slash, preference)).toEqual(slash);
        }
      }
  });

  it.each([
    ["Bbmaj7", 10, "maj7"],
    ["F#-7", 6, "m7"],
    ["Csus", 0, "sus4"],
    ["CM7", 0, "maj7"],
    ["Cm7", 0, "m7"],
    ["C△", 0, "maj7"],
    ["B♭min", 10, "min"],
    ["Bm7b5", 11, "m7b5"],
    ["Bø", 11, "m7b5"],
    ["F#m7-5", 6, "m7b5"],
    ["C°7", 0, "dim7"],
    ["Co", 0, "dim"],
    ["G+", 7, "aug"],
    ["E7sus", 4, "7sus4"],
    ["C6/9", 0, "6"],
    ["C2", 0, "add9"],
    ["D(add9)", 2, "add9"],
    ["Am9", 9, "m7"],
    ["G13", 7, "7"],
    ["em", 4, "min"],
    ["bb", 10, "maj"],
    ["E5", 4, "5"],
    ["Cb", 11, "maj"],
  ] as const)("reads %s", (text, root, quality) => expect(parseChord(text)).toEqual({ root, quality }));

  it("reads slash chords and tells no chord from nonsense", () => {
    expect(parseChord("Am/G")).toEqual({ root: 9, quality: "min", bass: 7 });
    expect(parseChord("D/F#")).toEqual({ root: 2, quality: "maj", bass: 6 });
    expect(parseChord("C/C")).toEqual({ root: 0, quality: "maj" });
    for (const none of ["N.C.", "NC", "n.c", "No chord"]) expect(parseChord(none)).toBeNull();
    for (const bad of ["", "H", "Hello", "Chorus", "CM7b5", "C/", "C/Q", "C/E/G", "add9"])
      expect(parseChord(bad), bad).toBeUndefined();
  });

  it("spells notes from the root and reads names aloud", () => {
    expect(chordNoteNames(chord("Cm"))).toEqual(["C", "E♭", "G"]);
    expect(chordNoteNames(chord("D"), "flats")).toEqual(["D", "F♯", "A"]);
    expect(chordNoteNames(chord("G#"))).toEqual(["G♯", "C", "D♯"]);
    expect(chordNoteNames(chord("C7/D"))).toEqual(["C", "E", "G", "B♭", "D"]);
    expect(chordName(chord("D/F#"), "flats")).toBe("D/F♯");
    expect(chordName(chord("F#m7"))).toBe("F♯m7");
    expect(spokenChordName(chord("F#m7"))).toBe("F sharp minor seventh");
    expect(spokenChordName(chord("C/G"))).toBe("C major with G in the bass");
  });

  it("uses flats in flat keys", () => {
    expect(accidentalsForKey({ root: 3, mode: "major" }, "sharps")).toBe("flats");
    expect(accidentalsForKey({ root: 0, mode: "minor" }, "sharps")).toBe("flats");
    expect(accidentalsForKey({ root: 9, mode: "major" }, "flats")).toBe("sharps");
    expect(accidentalsForKey({ root: 0, mode: "major" }, "flats")).toBe("flats");
    expect(accidentalsForKey(null, "sharps")).toBe("sharps");
  });
});

describe("moving chords", () => {
  it("transposes and wraps, bass included", () => {
    expect(transpose(chord("Am/G"), 3)).toEqual(chord("Cm/Bb"));
    expect(transpose(chord("C"), -1)).toEqual(chord("B"));
    for (const c of ALL) expect(transpose(transpose(c, 7), -7)).toEqual(c);
  });

  it("transposes a timeline without changing the original", () => {
    const timeline: Timeline = {
      version: 1,
      durationMs: 2000,
      bpm: 120,
      beatsMs: [0, 500],
      key: { root: 11, mode: "minor" },
      spans: [
        { startMs: 0, endMs: 1000, chord: chord("Bm"), confidence: 0.9 },
        { startMs: 1000, endMs: 2000, chord: null, confidence: 0.2 },
      ],
    };
    const before = structuredClone(timeline);
    const moved = transposeTimeline(timeline, 2);
    expect(moved.key).toEqual({ root: 1, mode: "minor" });
    expect(moved.spans.map((s) => s.chord)).toEqual([chord("C#m"), null]);
    expect(moved.beatsMs).toEqual(timeline.beatsMs);
    expect(timeline).toEqual(before);
  });

  it("simplifies to a triad or a seventh", () => {
    expect(simplify(chord("Cmaj7/G"))).toEqual(chord("C"));
    expect(simplify(chord("Dm7"))).toEqual(chord("Dm"));
    expect(simplify(chord("G9"), "seventh")).toEqual(chord("G7"));
    expect(simplify(chord("Bm7b5"))).toEqual(chord("Bdim"));
    expect(simplify(chord("Asus4"))).toEqual(chord("Asus4"));
  });

  it("finds the capo that saves the most barres", () => {
    const flat = bestCapo(names("Eb Bb Cm Ab"));
    expect(flat).toEqual({ fret: 1, shapes: names("D A Bm G"), barres: 1 });
    expect(bestCapo(names("G D Em C"))).toEqual({ fret: 0, shapes: names("G D Em C"), barres: 0 });
    expect(bestCapo(names("F Bb C Dm"))).toEqual({ fret: 3, shapes: names("D G A Bm"), barres: 1 });
    expect(bestCapo(names("Ab Eb Fm Db"))).toEqual({ fret: 1, shapes: names("G D Em C"), barres: 0 });
    expect(bestCapo([])).toEqual({ fret: 0, shapes: [], barres: 0 });
  });
});

describe("shipped shapes", () => {
  const cases = [
    ["guitar", guitar, []],
    // Four strings: a ninth goes without its root.
    ["ukulele", ukulele, ["9"]],
  ] as const;

  it.each(cases)("%s shapes hold only chord notes, all the needed ones, and fit one hand", async (id, file, rootless) => {
    expect(file.version).toBe(1);
    const open = STANDARD_TUNINGS[id];
    let count = 0;
    for (const c of ALL) {
      const list = file.shapes[c.quality][c.root];
      if (!list.length) {
        expect(id === "ukulele" && c.quality === "5", chordName(c)).toBe(true);
        continue;
      }
      const shapes = await shapesFor(c, id);
      expect(shapes).toHaveLength(list.length);
      expect(shapes.length).toBeLessThanOrEqual(MAX_SHAPES);
      expect(new Set(shapes.map(box)).size).toBe(shapes.length);
      for (const shape of shapes) {
        const label = `${id} ${chordName(c)} ${box(shape)}`;
        const notes = heard(shape, open);
        for (const n of notes) expect(chordTones(c), label).toContain(n);
        for (const i of CHORD_FORMULAS[c.quality].essential)
          if (i !== 0 || !(rootless as readonly string[]).includes(c.quality)) expect(notes, label).toContain(mod12(c.root + i));
        expect(shape.origin).toBe("curated");
        expectPlayable(shape, label);
        if (id === "guitar") expect(mod12(Math.min(...struck(shape, open))), label).toBe(c.root);
        count++;
      }
    }
    expect(count).toBeGreaterThan(650);
  });

  it("puts the asked-for bass lowest in every shipped slash chord", async () => {
    for (const key of Object.keys(guitar.slash)) {
      const [, root, minor, bass] = /^(\d+)(m?)\/(\d+)$/.exec(key)!;
      const c: Chord = { root: Number(root), quality: minor ? "min" : "maj", bass: Number(bass) };
      for (const shape of await shapesFor(c, "guitar")) {
        const label = `${chordName(c)} ${box(shape)}`;
        const notes = struck(shape, STANDARD_TUNINGS.guitar);
        expect(shape.origin, label).toBe("curated");
        expect(mod12(Math.min(...notes)), label).toBe(c.bass);
        for (const n of notes) expect(chordTones(c), label).toContain(mod12(n));
        expectPlayable(shape, label);
      }
    }
  });

  it("starts with the shapes beginners learn", async () => {
    const first = async (text: string, id: FrettedId) => box((await shapesFor(chord(text), id))[0]);
    const expected: Record<string, string> = {
      C: "x32010", A: "x02220", G: "320003", E: "022100", D: "xx0232", Am: "x02210", Em: "022000", Dm: "xx0231",
      F: "133211", Bm: "x24432", Cm: "x35543", Gm: "355333", Bb: "x13331", B7: "x21202", E7: "020100", A7: "x02020",
      D7: "xx0212", G7: "320001", C7: "x32310", Cmaj7: "x32000", Fmaj7: "xx3210", Am7: "x02010", Dm7: "xx0211",
      Cadd9: "x32030", Dsus4: "xx0233", Asus2: "x02200", E5: "022xxx", "C/G": "332010", "G/B": "x20033",
      "D/F#": "2x0232", "Am/G": "302210",
    };
    for (const [text, shape] of Object.entries(expected)) expect(await first(text, "guitar"), text).toBe(shape);
    const uke = { C: "0003", F: "2010", G: "0232", Am: "2000", D: "2220", Dm: "2210", Em: "0432", A: "2100", C7: "0001", G7: "0212" };
    for (const [text, shape] of Object.entries(uke)) expect(await first(text, "ukulele"), text).toBe(shape);
  });

  it("agrees with the list of barre-free chords used for the capo", async () => {
    for (const c of ALL) {
      if (c.quality === "5") continue;
      const [{ frets, barres }] = await shapesFor(c, "guitar");
      const wide = barres.some((fret) => frets.filter((f) => f === fret).length > 3);
      const open = frets.includes(0) && Math.max(...frets.map((f) => f ?? 0)) <= 4 && !wide;
      expect(needsBarre(c), `${chordName(c)} ${frets}`).toBe(!open);
    }
  });
});

describe("suggested shapes", () => {
  const cases: [string, FrettedId, readonly number[]][] = [
    ["mandolin", "mandolin", STANDARD_TUNINGS.mandolin],
    ["banjo", "banjo", STANDARD_TUNINGS.banjo],
    ["bass", "bass", STANDARD_TUNINGS.bass],
    ["drop D guitar", "guitar", TUNINGS["drop-d"].openMidi],
    ["open G guitar", "guitar", TUNINGS["open-g"].openMidi],
    ["low G ukulele", "ukulele", [55, 60, 64, 69]],
  ];

  it.each(cases)("%s: every chord has shapes one hand can hold", async (name, id, open) => {
    const drone = id === "banjo" ? 0 : undefined;
    for (const c of ALL) {
      const shapes = await shapesFor(c, id, open);
      expect(shapes.length, `${name} ${chordName(c)}`).toBeGreaterThan(0);
      expect(shapes.length).toBeLessThanOrEqual(MAX_SHAPES);
      for (const shape of shapes) {
        const label = `${name} ${chordName(c)} ${box(shape)}`;
        const notes = heard(shape, open, drone);
        expect(shape.origin).toBe("suggested");
        expect(shape.frets).toHaveLength(open.length);
        expectPlayable(shape, label);
        for (const n of heard(shape, open)) expect(chordTones(c), label).toContain(n);
        const third = CHORD_FORMULAS[c.quality].essential[1];
        expect(notes, label).toContain(mod12(c.root + third));
        if (id === "guitar") for (const i of CHORD_FORMULAS[c.quality].essential) expect(notes, label).toContain(mod12(c.root + i));
        if (id === "guitar" || id === "bass") expect(mod12(Math.min(...struck(shape, open))), label).toBe(c.root);
        if (id !== "bass" && c.quality !== "9") expect(notes, label).toContain(c.root);
        const inner = shape.frets.join().replace(/^,+|,+$/g, "").split(",").filter((f) => f === "").length;
        expect(inner, label).toBeLessThanOrEqual(id === "guitar" || id === "banjo" ? 1 : 0);
        // The short fifth string rings open or not at all.
        if (drone === 0) expect(shape.frets[0], label).toBe(chordTones(c).includes(7) ? 0 : null);
      }
    }
  });

  it("finds the shapes players know", () => {
    const has = (text: string, id: FrettedId, shape: string) =>
      expect(suggestShapes(chord(text), id, STANDARD_TUNINGS[id]).map(box), `${id} ${text}`).toContain(shape);
    has("G", "mandolin", "0023");
    has("C", "mandolin", "0230");
    has("D", "mandolin", "2002");
    has("G", "banjo", "00000");
    has("C", "banjo", "02012");
    has("C", "bass", "x320");
    has("D", "guitar", "xx0232");
  });

  it("keeps checked shapes when every string is tuned down alike", async () => {
    const shapes = await shapesFor(chord("Eb"), "guitar", TUNINGS["half-step-down"].openMidi);
    expect(shapes[0]).toMatchObject({ origin: "curated", frets: [0, 2, 2, 1, 0, 0] });
  });

  it("follows the bass of a slash chord on guitar and bass, and leaves it out elsewhere", async () => {
    const slash = chord("Cmaj7/G");
    for (const id of ["guitar", "bass"] as const)
      for (const shape of await shapesFor(slash, id)) expect(mod12(Math.min(...struck(shape, STANDARD_TUNINGS[id])))).toBe(7);
    expect(await shapesFor(slash, "ukulele")).toEqual(await shapesFor(chord("Cmaj7"), "ukulele"));
  });
});

describe("piano", () => {
  it("fits every chord into two octaves with its bass lowest and every needed note", () => {
    for (const c of [...ALL, ...ALL.map((a) => ({ ...a, bass: mod12(a.root + 2) }))]) {
      const notes = pianoNotes(c);
      const label = `${chordName(c)} ${notes}`;
      expect(mod12(notes[0]), label).toBe(c.bass ?? c.root);
      expect(notes, label).toEqual([...new Set(notes)].sort((a, b) => a - b));
      expect(notes[0]).toBeGreaterThanOrEqual(PIANO_LOW);
      expect(notes.at(-1)!).toBeLessThanOrEqual(PIANO_HIGH);
      expect(notes.length - 1, label).toBeLessThanOrEqual(4);
      for (const i of CHORD_FORMULAS[c.quality].essential) expect(notes.map(mod12), label).toContain(mod12(c.root + i));
      for (const n of notes) expect(chordTones(c), label).toContain(mod12(n));
    }
    expect(pianoNotes(chord("C"))).toEqual([48, 60, 64, 67]);
    expect(pianoNotes(chord("Cmaj7"))).toEqual([48, 64, 67, 71]);
  });
});

describe("chord drawings", () => {
  it("describes a shape in words", async () => {
    const [shape] = await shapesFor(chord("C"), "guitar");
    const html = renderToStaticMarkup(createElement(ChordDiagram, { chord: chord("C"), shape }));
    expect(html).toContain(
      'aria-label="C major: string 6 not played, string 5 fret 3 with finger 3, string 4 fret 2 with finger 2, string 3 open, string 2 fret 1 with finger 1, string 1 open"',
    );
  });

  it("mirrors for left-handed players without changing the words", async () => {
    const [shape] = await shapesFor(chord("D"), "guitar");
    const draw = (leftHanded: boolean) => renderToStaticMarkup(createElement(ChordDiagram, { chord: chord("D"), shape, leftHanded }));
    const label = (html: string) => /aria-label="([^"]+)"/.exec(html)![1];
    expect(label(draw(true))).toBe(label(draw(false)));
    expect(draw(true)).not.toBe(draw(false));
  });

  it("names the lit piano keys", () => {
    const html = renderToStaticMarkup(createElement(PianoDiagram, { chord: chord("Cm") }));
    expect(html).toContain('aria-label="C minor: left hand C, right hand C, E flat, G"');
    expect(html).toContain("E♭</text>");
  });
});
