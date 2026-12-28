import { CHORD_FORMULAS, chordTones, mod12 } from "./theory";
import type { Chord, FrettedId, Quality, Shape } from "./types";

/** Standard open strings in the order a chord box is drawn. The banjo starts with its short drone string. */
export const STANDARD_TUNINGS: Record<FrettedId, readonly number[]> = {
  guitar: [40, 45, 50, 55, 59, 64],
  ukulele: [67, 60, 64, 69],
  bass: [28, 33, 38, 43],
  mandolin: [55, 62, 69, 76],
  banjo: [67, 50, 55, 59, 62],
};

export const MAX_SHAPES = 4;

interface ShapeFile {
  version: number;
  /** "frets:fingers" per shape, by quality and then root. */
  shapes: Record<Quality, string[][]>;
  /** The same for major and minor chords over another bass, keyed like "0/7" and "9m/7". */
  slash?: Record<string, string[]>;
}

const FILES = {
  guitar: () => import("./data/guitar.json"),
  ukulele: () => import("./data/ukulele.json"),
};

async function loadShapes(instrument: keyof typeof FILES): Promise<ShapeFile> {
  return (await FILES[instrument]()).default as ShapeFile;
}

const readDigits = (text: string) => [...text].map((c) => (c === "x" ? null : parseInt(c, 36)));

/** Frets where one finger holds down more than one string. */
function barresFrom(frets: Shape["frets"], fingers: number[]) {
  const found = new Set<number>();
  fingers.forEach((finger, i) => {
    if (finger > 0 && fingers.indexOf(finger) !== i) found.add(frets[i]!);
  });
  return [...found].sort((a, b) => a - b);
}

function decodeShape(text: string): Shape {
  const [frets, fingers] = text.split(":").map(readDigits);
  const held = fingers.map((f) => f ?? 0);
  return { frets, fingers: held, barres: barresFrom(frets, held), origin: "curated" };
}

/** How far the tuning sits from standard when every string moved by the same amount. */
function evenShift(openMidi: readonly number[], standard: readonly number[]): number | null {
  if (openMidi.length !== standard.length) return null;
  const shift = openMidi[0] - standard[0];
  return openMidi.every((m, i) => m - standard[i] === shift) ? shift : null;
}

/**
 * Ways to play a chord, easiest first. Checked shapes come first where the tuning has them; anything else
 * is worked out. Only guitar and bass follow a slash chord's bass note. Others play the plain chord.
 */
export async function shapesFor(
  chord: Chord,
  instrument: FrettedId,
  openMidi: readonly number[] = STANDARD_TUNINGS[instrument],
): Promise<Shape[]> {
  const root = mod12(chord.root);
  const bass = instrument === "guitar" || instrument === "bass" ? mod12(chord.bass ?? root) : root;

  if (instrument === "guitar" || instrument === "ukulele") {
    // A guitar tuned a half step down uses the same shapes, one name higher.
    const shift = evenShift(openMidi, STANDARD_TUNINGS[instrument]);
    if (shift !== null) {
      const file = await loadShapes(instrument);
      const from = mod12(root - shift);
      const over = `/${mod12(bass - shift)}`;
      let list: string[] | undefined;
      if (bass === root) list = file.shapes[chord.quality][from];
      else if (chord.quality === "maj") list = file.slash?.[from + over];
      else if (chord.quality === "min") list = file.slash?.[`${from}m${over}`];
      if (list?.length) return list.map(decodeShape);
    }
  }
  return suggestShapes({ root, quality: chord.quality, ...(bass !== root && { bass }) }, instrument, openMidi);
}

const HIGHEST_FRET = 12;
/** Frets from the lowest to the highest finger, counting both. */
const HAND_SPAN = 4;

/** Gives each held string a finger, or null when it takes more than four. */
function assignFingers(frets: Shape["frets"]): number[] | null {
  const fingers = frets.map(() => 0);
  const held = frets.flatMap((fret, string) => (fret ? [{ fret, string }] : []));
  if (!held.length) return fingers;
  held.sort((a, b) => a.fret - b.fret || a.string - b.string);

  const low = held[0].fret;
  const lowest = held.filter((h) => h.fret === low);
  const others = held.slice(lowest.length);
  const between = frets.slice(lowest[0].string, lowest.at(-1)!.string + 1);
  const canBarre = lowest.length > 1 && between.every((f) => f !== null && f >= low);
  const barre = canBarre && (held.length > 4 || lowest.length > 3 || (lowest.length > 1 && others.length > 1));

  let next = 1;
  if (barre) {
    for (const h of lowest) fingers[h.string] = 1;
    next = 2;
  }
  const rest = barre ? others : held;
  if (rest.length > 5 - next) return null;
  rest.forEach((h, i) => {
    // Skip a finger where a fret is skipped, as long as enough are left for the strings to come.
    const finger = Math.max(next, Math.min(h.fret - low + 1, 4 - (rest.length - 1 - i)));
    fingers[h.string] = finger;
    next = finger + 1;
  });
  return fingers;
}

interface Rules {
  open: readonly number[];
  /** Index of a string that only ever rings open, such as the banjo's short fifth string. */
  drone: number | null;
  /** Fewest strings that must sound, not counting the drone. */
  fewest: number;
  /** The lowest note has to be the root, or the bass of a slash chord. */
  bassLowest: boolean;
  /** Power chords are played on a few strings, so leaving the others out costs nothing. */
  sparse: boolean;
}

/** Lower is easier to play and fuller to hear. */
function effortOf(frets: Shape["frets"], fingers: number[], barres: number[], missing: number, rules: Rules, bass: number) {
  const { open, drone } = rules;
  const held = frets.filter((f): f is number => !!f);
  const low = held.length ? Math.min(...held) : 0;
  const high = held.length ? Math.max(...held) : 0;
  const playable = frets.filter((_, i) => i !== drone);
  const first = playable.findIndex((f) => f !== null);
  const last = playable.findLastIndex((f) => f !== null);
  const inner = playable.slice(first, last + 1).filter((f) => f === null).length;
  const muted = playable.filter((f) => f === null).length;
  const lowestNote = Math.min(...frets.flatMap((f, i) => (f === null || i === drone ? [] : [open[i] + f])));
  return (
    high * 1.5 +
    low * 0.5 +
    new Set(fingers.filter(Boolean)).size +
    (high - low) +
    barres.length * 3 +
    inner * 5 +
    (rules.sparse ? 0 : muted * 2) +
    missing * 3 +
    // A stretch from ringing open strings to high frets is hard to place and to mute.
    (frets.includes(0) && low > 4 ? 6 : 0) +
    (mod12(lowestNote) === bass ? 0 : 4)
  );
}

function rulesFor(instrument: FrettedId, open: readonly number[], quality: Quality): Rules {
  const drone = instrument === "banjo" && open.length === 5 ? 0 : null;
  const strings = open.length - (drone === null ? 0 : 1);
  const sparse = quality === "5" && open.length > 5;
  return {
    open,
    drone,
    fewest: instrument === "bass" || sparse ? 3 : Math.min(4, strings),
    bassLowest: instrument === "guitar" || instrument === "bass",
    sparse,
  };
}

const suggested = new Map<string, Shape[]>();

/** Works out shapes for any tuning. Bass shapes hold one chord tone per string, to be played one at a time. */
export function suggestShapes(chord: Chord, instrument: FrettedId, openMidi: readonly number[]): Shape[] {
  const key = [chord.root, chord.quality, chord.bass, instrument, ...openMidi].join();
  const known = suggested.get(key);
  if (known) return known;

  const rules = rulesFor(instrument, openMidi, chord.quality);
  const { essential } = CHORD_FORMULAS[chord.quality];
  // The fuller the better, but four strings cannot always hold every note of a big chord within reach.
  const attempts = [
    { needed: essential, fewest: rules.fewest },
    { needed: essential, fewest: 3 },
    { needed: essential.filter((i) => i !== 0), fewest: 3 },
    { needed: essential.slice(0, 2), fewest: 2 },
  ];
  let shapes: Shape[] = [];
  for (const { needed, fewest } of attempts) {
    shapes = search(chord, { ...rules, fewest: Math.min(fewest, rules.fewest) }, needed);
    if (shapes.length) break;
  }
  suggested.set(key, shapes);
  return shapes;
}

function search(chord: Chord, rules: Rules, needed: number[]): Shape[] {
  const { open, drone, fewest, bassLowest } = rules;
  const root = mod12(chord.root);
  const bass = mod12(chord.bass ?? root);
  const tones = chordTones(chord);
  const required = needed.map((i) => mod12(root + i));
  const found = new Map<string, { shape: Shape; effort: number }>();

  const consider = (frets: Shape["frets"]) => {
    const id = frets.join();
    if (found.has(id)) return;
    const struck = frets.flatMap((f, i) => (f === null || i === drone ? [] : [open[i] + f]));
    if (struck.length < fewest) return;
    // The drone rings an octave up and easily goes unheard, so the fretting hand must hold every needed note.
    const heard = new Set(struck.map(mod12));
    if (!required.every((t) => heard.has(t))) return;
    if (bassLowest && mod12(Math.min(...struck)) !== bass) return;

    const inside = frets.slice(
      frets.findIndex((f, i) => f !== null && i !== drone),
      frets.findLastIndex((f) => f !== null) + 1,
    );
    if (inside.filter((f) => f === null).length > (open.length > 5 ? 1 : 0)) return;

    const fingers = assignFingers(frets);
    if (!fingers) return;
    const barres = barresFrom(frets, fingers);
    const missing = tones.filter((t) => !heard.has(t)).length;
    const effort = effortOf(frets, fingers, barres, missing, rules, bass);
    found.set(id, { shape: { frets, fingers, barres, origin: "suggested" }, effort });
  };

  for (let position = 1; position <= HIGHEST_FRET - HAND_SPAN + 1; position++) {
    const choices = open.map((midi, i) => {
      const rings = tones.includes(mod12(midi));
      if (i === drone) return [rings ? 0 : null];
      const frets: (number | null)[] = rings ? [null, 0] : [null];
      for (let fret = position; fret < position + HAND_SPAN; fret++) if (tones.includes(mod12(midi + fret))) frets.push(fret);
      return frets;
    });
    const walk = (frets: Shape["frets"]) => {
      if (frets.length === open.length) return consider(frets);
      for (const fret of choices[frets.length]) walk([...frets, fret]);
    };
    walk([]);
  }

  const picked: Shape[] = [];
  for (const { shape } of [...found.values()].sort((a, b) => a.effort - b.effort)) {
    // The same grip with a string left out is not another way to play it.
    const repeat = picked.some((p) => p.frets.every((f, i) => f === shape.frets[i] || f === null || shape.frets[i] === null));
    if (!repeat) picked.push(shape);
    if (picked.length === MAX_SHAPES) break;
  }
  return picked;
}

/** The two octaves every piano chord is drawn in: the bass in the lower one, the chord in the upper. */
export const PIANO_LOW = 48;
export const PIANO_HIGH = 71;

/**
 * Left hand on the bass, right hand on the chord between middle C and the B above, so the right hand hardly
 * moves from one chord to the next. The right hand leaves the root to the left once there are four notes.
 */
export function pianoNotes(chord: Chord): number[] {
  const root = mod12(chord.root);
  const bass = mod12(chord.bass ?? root);
  let tones = CHORD_FORMULAS[chord.quality].intervals.map((i) => mod12(root + i));
  if (tones.length > 3 && bass === root) tones = tones.filter((t) => t !== root);
  // Five notes are too many for one hand, and the fifth is missed least.
  if (tones.length > 4) tones = tones.filter((t) => t !== mod12(root + 7));
  return [PIANO_LOW + bass, ...tones.map((t) => PIANO_LOW + 12 + t).sort((a, b) => a - b)];
}
