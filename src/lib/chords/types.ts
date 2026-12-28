/** Chord qualities the app can name, draw and play. */
export const QUALITIES = [
  "maj", "min", "7", "maj7", "m7", "sus2", "sus4", "7sus4", "dim", "dim7", "aug", "6", "m6", "9", "add9", "m7b5", "5",
] as const;
export type Quality = (typeof QUALITIES)[number];

/** Roots and basses are pitch classes, C = 0 to B = 11. */
export interface Chord {
  root: number;
  quality: Quality;
  bass?: number;
}

export type FrettedId = "guitar" | "ukulele" | "bass" | "mandolin" | "banjo";
export type ChordInstrumentId = FrettedId | "piano";

/** One way to play a chord. Lowest-pitched-looking string first, as a chord box is drawn. */
export interface Shape {
  /** Absolute fret for each string; 0 is open, null is not played. */
  frets: (number | null)[];
  /** Finger for each string, 0 where none is needed. */
  fingers?: number[];
  /** Frets held by one finger across several strings. */
  barres: number[];
  /** Curated shapes come from a checked collection; suggested ones are worked out from the tuning. */
  origin: "curated" | "suggested";
}

export interface ChordSpan {
  startMs: number;
  endMs: number;
  /** Null where no chord is heard. */
  chord: Chord | null;
  /** 0 to 1. Below `LOW_CONFIDENCE` the app shows the chord as a guess. */
  confidence: number;
}

export const LOW_CONFIDENCE = 0.5;

/** The chords of one song. Never holds any of its sound. */
export interface Timeline {
  version: 1;
  durationMs: number;
  bpm: number | null;
  beatsMs: number[];
  key: { root: number; mode: "major" | "minor" } | null;
  spans: ChordSpan[];
}

export type SongSource = "listen" | "file" | "manual" | "starter" | "chart" | "library";

export interface Song {
  id: string;
  title: string;
  artist: string;
  source: SongSource;
  timeline: Timeline;
  /** Where the song plays, tidied. Songs saved before links were kept have none. */
  link?: string;
  /** Beats in a bar over the kind of beat, where someone wrote it down. */
  meter?: string;
  /** For shared songs: whether a person has checked the chords. */
  checked?: boolean;
  createdAt: number;
  updatedAt: number;
}

/** What the detection engine offers the page. Everything runs on the visitor's device. */
export interface ChordEngine {
  /** Mono samples at any rate. `onProgress` gets 0 to 1. Rejects with an AbortError when `signal` aborts. */
  analyze(
    samples: Float32Array,
    sampleRate: number,
    options?: { onProgress?: (done: number) => void; signal?: AbortSignal },
  ): Promise<Timeline>;
}
