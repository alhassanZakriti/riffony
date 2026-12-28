import { pitchClassName } from "@/features/fretboard/engine/note-calculator";
import type { AccidentalPreference } from "@/types";
import type { Chord, Quality, Timeline } from "./types";

export const mod12 = (n: number) => ((n % 12) + 12) % 12;

interface QualityInfo {
  /** Written after the root. */
  symbol: string;
  /** Read out after the root. */
  spoken: string;
  /** Semitones above the root. */
  intervals: number[];
  /** Notes that make the chord what it is. The rest may be left out where fingers run short. */
  essential: number[];
  /** Letter steps above the root, so a third is always written two letters up. */
  steps: number[];
}

const define = (
  symbol: string,
  spoken: string,
  intervals: number[],
  steps: number[],
  essential = intervals,
): QualityInfo => ({ symbol, spoken, intervals, essential, steps });

export const CHORD_FORMULAS: Record<Quality, QualityInfo> = {
  maj: define("", "major", [0, 4, 7], [0, 2, 4], [0, 4]),
  min: define("m", "minor", [0, 3, 7], [0, 2, 4], [0, 3]),
  "7": define("7", "seventh", [0, 4, 7, 10], [0, 2, 4, 6], [0, 4, 10]),
  maj7: define("maj7", "major seventh", [0, 4, 7, 11], [0, 2, 4, 6], [0, 4, 11]),
  m7: define("m7", "minor seventh", [0, 3, 7, 10], [0, 2, 4, 6], [0, 3, 10]),
  sus2: define("sus2", "suspended second", [0, 2, 7], [0, 1, 4]),
  sus4: define("sus4", "suspended fourth", [0, 5, 7], [0, 3, 4]),
  "7sus4": define("7sus4", "seventh suspended fourth", [0, 5, 7, 10], [0, 3, 4, 6], [0, 5, 10]),
  dim: define("dim", "diminished", [0, 3, 6], [0, 2, 4]),
  dim7: define("dim7", "diminished seventh", [0, 3, 6, 9], [0, 2, 4, 6]),
  aug: define("aug", "augmented", [0, 4, 8], [0, 2, 4]),
  "6": define("6", "sixth", [0, 4, 7, 9], [0, 2, 4, 5], [0, 4, 9]),
  m6: define("m6", "minor sixth", [0, 3, 7, 9], [0, 2, 4, 5], [0, 3, 9]),
  "9": define("9", "ninth", [0, 4, 7, 10, 2], [0, 2, 4, 6, 1], [0, 4, 10, 2]),
  add9: define("add9", "added ninth", [0, 4, 7, 2], [0, 2, 4, 1], [0, 4, 2]),
  m7b5: define("m7♭5", "minor seventh flat five", [0, 3, 6, 10], [0, 2, 4, 6]),
  "5": define("5", "power chord", [0, 7], [0, 4]),
};

/** Pitch classes of the chord, root first. A bass note from outside the chord comes last. */
export function chordTones(chord: Chord): number[] {
  const tones = CHORD_FORMULAS[chord.quality].intervals.map((i) => mod12(chord.root + i));
  return chord.bass === undefined || tones.includes(mod12(chord.bass)) ? tones : [...tones, mod12(chord.bass)];
}

/** Major keys whose signature uses flats: F, B♭, E♭, A♭ and D♭. */
const FLAT_KEYS = [5, 10, 3, 8, 1];

/** Flats in flat keys, sharps in sharp keys, and the player's own choice where neither applies. */
export function accidentalsForKey(key: Timeline["key"], preference: AccidentalPreference): AccidentalPreference {
  if (!key) return preference;
  const major = mod12(key.mode === "minor" ? key.root + 3 : key.root);
  if (major === 0 || major === 6) return preference;
  return FLAT_KEYS.includes(major) ? "flats" : "sharps";
}

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const LETTER_PITCH = [0, 2, 4, 5, 7, 9, 11];

/**
 * Names of the notes in `chordTones` order, spelled from the root: the third of C minor is E♭, not D♯.
 * Notes that would come out as B♯, F♭ or a double accidental keep their everyday name.
 */
export function chordNoteNames(chord: Chord, preference: AccidentalPreference = "sharps"): string[] {
  const rootName = pitchClassName(chord.root, preference);
  const letter = LETTERS.indexOf(rootName[0]);
  const { steps } = CHORD_FORMULAS[chord.quality];
  return chordTones(chord).map((tone, i) => {
    const plain = pitchClassName(tone, preference);
    if (steps[i] === undefined || plain.length === 1) return plain;
    const at = (letter + steps[i]) % 7;
    const shift = mod12(tone - LETTER_PITCH[at]);
    if (shift === 1) return `${LETTERS[at]}♯`;
    if (shift === 11) return `${LETTERS[at]}♭`;
    return plain;
  });
}

/** The bass takes its spelling from the chord when it belongs to it, so D/F♯ never reads D/G♭. */
function bassName(chord: Chord, preference: AccidentalPreference) {
  if (chord.bass === undefined || mod12(chord.bass) === mod12(chord.root)) return null;
  return chordNoteNames(chord, preference)[chordTones(chord).indexOf(mod12(chord.bass))];
}

export function chordName(chord: Chord, preference: AccidentalPreference = "sharps"): string {
  const bass = bassName(chord, preference);
  return `${pitchClassName(chord.root, preference)}${CHORD_FORMULAS[chord.quality].symbol}${bass ? `/${bass}` : ""}`;
}

const speakNote = (name: string) => name.replace("♯", " sharp").replace("♭", " flat");

/** "F sharp minor seventh", for screen readers. */
export function spokenChordName(chord: Chord, preference: AccidentalPreference = "sharps"): string {
  const bass = bassName(chord, preference);
  const name = `${speakNote(pitchClassName(chord.root, preference))} ${CHORD_FORMULAS[chord.quality].spoken}`;
  return bass ? `${name} with ${speakNote(bass)} in the bass` : name;
}

const NOTE = /^([A-Ga-g])([#♯b♭]?)/;

function readNote(text: string): number | undefined {
  const match = NOTE.exec(text);
  if (!match) return undefined;
  const accidental = match[2] === "" ? 0 : "#♯".includes(match[2]) ? 1 : -1;
  return mod12(LETTER_PITCH[LETTERS.indexOf(match[1].toUpperCase())] + accidental);
}

/** Spellings after the root, once brackets, spaces and symbols are tidied. Bigger chords fall to the nearest we can draw. */
const SPELLINGS: Record<Quality, string> = {
  maj: "|maj|major|M",
  min: "m|min|minor|mmaj7|minmaj7|mM7|madd9",
  "7": "7|dom7|dom|13|7b9|7#9|7#11|7b13|7b5|9#11|13b9",
  maj7: "maj7|major7|M7|ma7|maj9|M9|maj11|maj13|maj7#11|j7",
  m7: "m7|min7|minor7|mi7|m9|min9|m11|min11|m13",
  sus2: "sus2",
  sus4: "sus4|sus|4|sus2sus4",
  "7sus4": "7sus4|7sus|9sus4|9sus|11|13sus4|13sus",
  dim: "dim|diminished|o|mb5",
  dim7: "dim7|diminished7|o7",
  aug: "aug|augmented|+|#5|aug7|+7|7#5|7+|maj7#5",
  "6": "6|maj6|M6|69|6add9",
  m6: "m6|min6|m69",
  "9": "9|dom9",
  add9: "add9|2|add2|9add|majadd9",
  m7b5: "m7b5|min7b5|ø|ø7|h7|h",
  "5": "5|no3|power",
};

const BY_SPELLING = new Map(
  Object.entries(SPELLINGS).flatMap(([quality, list]) => list.split("|").map((s) => [s, quality as Quality] as const)),
);

function readQuality(text: string): Quality | undefined {
  const tidy = text
    .replace(/[\s(),]/g, "")
    .replace(/♭/g, "b")
    .replace(/♯/g, "#")
    .replace(/[Δ△]7?/g, "maj7")
    .replace(/°/g, "o")
    .replace(/[-−]5$/, "b5")
    .replace(/\+5$/, "#5")
    .replace(/^[-−]/, "m")
    .replace(/^mi(?!n)/, "m")
    .replace(/^ma(?!j)/, "maj");
  // Case tells M7 from m7, so a lone capital M is never read as minor.
  return BY_SPELLING.get(tidy) ?? (/^M(?![A-Za-z])/.test(tidy) ? undefined : BY_SPELLING.get(tidy.toLowerCase()));
}

/** Reads a typed chord. Null means "no chord" (N.C.); undefined means the text could not be read. */
export function parseChord(text: string): Chord | null | undefined {
  const trimmed = text.trim();
  if (/^(n\.?\s?c\.?|n|no chord)$/i.test(trimmed)) return null;

  const root = readNote(trimmed);
  if (root === undefined) return undefined;
  const rest = trimmed.replace(NOTE, "").replace(/6\s*\/\s*9/, "69");
  const [body, bassText, ...extra] = rest.split("/");
  if (extra.length) return undefined;

  const quality = readQuality(body);
  if (!quality) return undefined;
  if (bassText === undefined) return { root, quality };

  const bass = readNote(bassText.trim());
  if (bass === undefined || bassText.trim().replace(NOTE, "") !== "") return undefined;
  return bass === root ? { root, quality } : { root, quality, bass };
}

export function transpose(chord: Chord, semitones: number): Chord {
  const moved: Chord = { root: mod12(chord.root + semitones), quality: chord.quality };
  if (chord.bass !== undefined) moved.bass = mod12(chord.bass + semitones);
  return moved;
}

export function transposeTimeline(timeline: Timeline, semitones: number): Timeline {
  return {
    ...timeline,
    key: timeline.key && { ...timeline.key, root: mod12(timeline.key.root + semitones) },
    spans: timeline.spans.map((span) => ({ ...span, chord: span.chord && transpose(span.chord, semitones) })),
  };
}

/** Roots whose usual guitar shape rings open strings near the nut and needs no full barre. */
const OPEN_ON_GUITAR: Record<Exclude<Quality, "5">, number[]> = {
  maj: [0, 2, 4, 7, 9],
  min: [2, 4, 9],
  "7": [0, 2, 4, 7, 9, 11],
  maj7: [0, 2, 4, 5, 7, 9],
  m7: [2, 4, 9],
  sus2: [0, 2, 7, 9],
  sus4: [0, 2, 4, 7, 9],
  "7sus4": [2, 4, 7, 9, 11],
  dim: [6, 9],
  dim7: [2, 4, 5, 7, 9, 10],
  aug: [2, 4, 7, 9, 11],
  "6": [0, 2, 4, 7, 11],
  m6: [2, 4, 5, 9, 11],
  "9": [3, 4, 7, 9, 10],
  add9: [0, 4, 7, 9, 10],
  m7b5: [2, 4, 5, 6, 9],
};

/** Power chords take two or three fingers anywhere on the neck. */
export const needsBarre = ({ root, quality }: Chord) => quality !== "5" && !OPEN_ON_GUITAR[quality].includes(mod12(root));

export const MAX_CAPO = 7;

export interface CapoChoice {
  /** 0 means no capo. */
  fret: number;
  /** What to finger once the capo is on, in the order the chords were given. */
  shapes: Chord[];
  /** How many of the shapes still need a barre. */
  barres: number;
}

/** The lowest capo position that needs the fewest barre chords. A chord given twice counts twice. */
export function bestCapo(chords: readonly Chord[]): CapoChoice {
  let best: CapoChoice | null = null;
  for (let fret = 0; fret <= MAX_CAPO; fret++) {
    const shapes = chords.map((chord) => transpose(chord, -fret));
    const barres = shapes.filter(needsBarre).length;
    if (!best || barres < best.barres) best = { fret, shapes, barres };
  }
  return best!;
}

const TRIADS: Partial<Record<Quality, Quality>> = {
  "7": "maj",
  maj7: "maj",
  "6": "maj",
  "9": "maj",
  add9: "maj",
  m7: "min",
  m6: "min",
  dim7: "dim",
  m7b5: "dim",
  "7sus4": "sus4",
};
const SEVENTHS: Partial<Record<Quality, Quality>> = { "9": "7", "6": "maj", add9: "maj", m6: "min" };

/** An easier chord that still fits the song. Always drops a separate bass note. */
export function simplify(chord: Chord, to: "triad" | "seventh" = "triad"): Chord {
  const map = to === "triad" ? TRIADS : SEVENTHS;
  return { root: chord.root, quality: map[chord.quality] ?? chord.quality };
}
