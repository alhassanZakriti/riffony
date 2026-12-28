import type { Chord, Quality } from "@/lib/chords/types";

/** The model's fourteen qualities in its own order, by our nearest name. */
const MODEL_QUALITIES: Quality[] = [
  "min",
  "maj",
  "dim",
  "aug",
  "m6",
  "6",
  "m7",
  "min", // A minor chord with a major seventh: the triad is the part we can name.
  "maj7",
  "7",
  "dim7",
  "m7b5",
  "sus2",
  "sus4",
];

/** The model's classes: every quality on every root, then "some other chord" and "no chord". */
export const CLASSES = 170;
export const OTHER = 168;
export const NO_CHORD = 169;

export const CLASS_CHORDS: (Chord | null)[] = Array.from({ length: CLASSES }, (_, i) =>
  i < OTHER ? { root: Math.floor(i / 14), quality: MODEL_QUALITIES[i % 14] } : null,
);

export const sameChord = (a: Chord | null, b: Chord | null) =>
  a === b || (!!a && !!b && a.root === b.root && a.quality === b.quality && a.bass === b.bass);
