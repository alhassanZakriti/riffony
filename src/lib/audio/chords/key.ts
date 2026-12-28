import type { ChordSpan, Quality, Timeline } from "@/lib/chords/types";

type Key = NonNullable<Timeline["key"]>;
type Third = "major" | "minor" | "diminished" | "open";

/** Too little music to name a key. */
const MIN_CHORD_MS = 4000;

const THIRDS: Record<Quality, Third> = {
  maj: "major",
  "7": "major",
  maj7: "major",
  "6": "major",
  "9": "major",
  add9: "major",
  aug: "major",
  min: "minor",
  m7: "minor",
  m6: "minor",
  dim: "diminished",
  dim7: "diminished",
  m7b5: "diminished",
  sus2: "open",
  sus4: "open",
  "7sus4": "open",
  "5": "open",
};

/** Chords that belong to a key, by semitones above its tonic. Minor also has the major fifth of its harmonic scale. */
const DEGREES: Record<Key["mode"], Record<number, Third[]>> = {
  major: { 0: ["major"], 2: ["minor"], 4: ["minor"], 5: ["major"], 7: ["major"], 9: ["minor"], 11: ["diminished"] },
  minor: {
    0: ["minor"],
    2: ["diminished"],
    3: ["major"],
    5: ["minor"],
    7: ["minor", "major"],
    8: ["major"],
    10: ["major"],
  },
};

/** The key whose own chords fill the song best, leaning on its tonic, its fifth and where the song starts and ends. */
export function keyOf(spans: ChordSpan[]): Key | null {
  const heard = spans.flatMap(({ chord, startMs, endMs, confidence }) =>
    chord ? [{ ...chord, third: THIRDS[chord.quality], weight: (endMs - startMs) * (0.25 + confidence) }] : [],
  );
  const total = heard.reduce((sum, chord) => sum + chord.weight, 0);
  const time = spans.reduce((sum, span) => sum + (span.chord ? span.endMs - span.startMs : 0), 0);
  if (time < MIN_CHORD_MS) return null;

  let best: Key | null = null;
  let top = -Infinity;
  for (const mode of ["major", "minor"] as const) {
    for (let root = 0; root < 12; root++) {
      const degree = (chord: (typeof heard)[number]) => (chord.root - root + 12) % 12;
      const isTonic = (chord: (typeof heard)[number]) =>
        degree(chord) === 0 && (chord.third === mode || chord.third === "open");
      let score = 0;
      for (const chord of heard) {
        const fits = DEGREES[mode][degree(chord)];
        const share = chord.weight / total;
        if (fits && (chord.third === "open" || fits.includes(chord.third))) score += share;
        if (isTonic(chord)) score += 0.5 * share;
        if (degree(chord) === 7 && chord.third === "major") score += 0.3 * share;
      }
      if (isTonic(heard[0])) score += 0.1;
      if (isTonic(heard[heard.length - 1])) score += 0.06;
      if (score > top) {
        top = score;
        best = { root, mode };
      }
    }
  }
  return best;
}
