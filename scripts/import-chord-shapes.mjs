/**
 * Builds the guitar and ukulele shape files from a clone of https://github.com/tombatossals/chords-db (MIT).
 *
 *   node scripts/import-chord-shapes.mjs <path to chords-db>
 *
 * A shape is kept only if its notes match its name and one hand can hold it as written. Each is stored as
 * "frets:fingers", lowest string first, with x for a string that is not played and a, b, c... for frets 10 and up.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const VERSION = 1;
const MAX_FRET = 13;
const MAX_SHAPES = 4;
const MAX_SLASH_SHAPES = 2;
const OUT = fileURLToPath(new URL("../src/lib/chords/data/", import.meta.url));

/** Our quality: [chords-db suffix, every note, notes that must be heard]. The fifth can often be left out. */
const QUALITIES = {
  maj: ["major", [0, 4, 7], [0, 4]],
  min: ["minor", [0, 3, 7], [0, 3]],
  7: ["7", [0, 4, 7, 10], [0, 4, 10]],
  maj7: ["maj7", [0, 4, 7, 11], [0, 4, 11]],
  m7: ["m7", [0, 3, 7, 10], [0, 3, 10]],
  sus2: ["sus2", [0, 2, 7], [0, 2, 7]],
  sus4: ["sus4", [0, 5, 7], [0, 5, 7]],
  "7sus4": ["7sus4", [0, 5, 7, 10], [0, 5, 10]],
  dim: ["dim", [0, 3, 6], [0, 3, 6]],
  dim7: ["dim7", [0, 3, 6, 9], [0, 3, 6, 9]],
  aug: ["aug", [0, 4, 8], [0, 4, 8]],
  6: ["6", [0, 4, 7, 9], [0, 4, 9]],
  m6: ["m6", [0, 3, 7, 9], [0, 3, 9]],
  9: ["9", [0, 2, 4, 7, 10], [0, 2, 4, 10]],
  add9: ["add9", [0, 2, 4, 7], [0, 2, 4]],
  m7b5: ["m7b5", [0, 3, 6, 10], [0, 3, 6, 10]],
  5: ["5", [0, 7], [0, 7]],
};

/**
 * Four strings leave no room for the root of a ninth, so `needed` lets the ukulele drop it.
 * `first` puts the shape most players learn ahead of one that only scores as easier, with
 * fingers where they need fixing.
 */
const INSTRUMENTS = {
  guitar: {
    open: [40, 45, 50, 55, 59, 64],
    rootLowest: true,
    first: {
      min: { 0: "x35543", 1: "x46654", 7: "355333" },
      maj: { 8: "466544" },
      dim: { 0: "x3454x", 1: "x4565x", 2: "x5676x", 11: "x2343x" },
      add9: { 0: "x32030" },
      9: { 9: "x02423" },
      maj7: { 0: "x32000:032000" },
    },
    /** Usual shapes the collection lacks or fingers wrongly. Written by hand and checked like the rest. */
    slashFirst: { "2/6": "2x0232:100243", "2/9": "x00232:000132", "7/11": "x20033:020034", "9/1": "x42220:041230" },
  },
  ukulele: { open: [67, 60, 64, 69], rootLowest: false, needed: { 9: [2, 4, 10] } },
};

const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLATS = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#" };
const pitchClass = (name) => NAMES.indexOf(FLATS[name] ?? name);
const mod12 = (n) => ((n % 12) + 12) % 12;

const decode = (text) => [...text].map((c) => (c === "x" ? -1 : parseInt(c, 36)));
const encode = (list) => list.map((v) => (v < 0 ? "x" : v.toString(36))).join("");

/** Leaves out strings below the root, so the chord starts on the note it is named after. */
function trimToBass(shape, open, bass) {
  const start = shape.frets.findIndex((f, i) => f >= 0 && mod12(open[i] + f) === bass);
  if (start < 0) return shape;
  return { frets: shape.frets.map((f, i) => (i < start ? -1 : f)), fingers: shape.fingers.map((f, i) => (i < start ? 0 : f)) };
}

/** Where fingers share a fret on nearby strings, the one nearer the thumb takes the lower string. */
function uncross({ frets, fingers }) {
  const out = [...fingers];
  for (const fret of new Set(frets.filter((f) => f > 0))) {
    const at = frets.flatMap((f, i) => (f === fret ? [i] : []));
    if (at.at(-1) - at[0] > 2 || new Set(at.map((i) => fingers[i])).size < at.length) continue;
    const sorted = at.map((i) => fingers[i]).sort((a, b) => a - b);
    at.forEach((i, n) => (out[i] = sorted[n]));
  }
  return { frets, fingers: out };
}

/** One finger per fret, held flat only where nothing under it has to ring lower, and no crossed fingers. */
function playable(frets, fingers) {
  const held = frets.flatMap((fret, string) => (fret > 0 ? [{ string, fret, finger: fingers[string] }] : []));
  if (frets.some((fret, i) => fret <= 0 && fingers[i] !== 0)) return false;
  if (held.some((h) => !(h.finger >= 1 && h.finger <= 4))) return false;
  if (held.length && Math.max(...held.map((h) => h.fret)) - Math.min(...held.map((h) => h.fret)) > 3) return false;
  return held.every((a) =>
    held.every((b) => {
      if (a.finger < b.finger) return a.fret <= b.fret;
      if (a.finger > b.finger || a.string >= b.string) return true;
      return a.fret === b.fret && frets.slice(a.string, b.string).every((f) => f < 0 || f >= a.fret);
    }),
  );
}

function matches(frets, open, root, [, all, needed], bass) {
  const midi = frets.flatMap((fret, i) => (fret < 0 ? [] : [open[i] + fret]));
  const heard = new Set(midi.map((m) => mod12(m - root)));
  const allowed = bass === undefined ? all : [...all, mod12(bass - root)];
  if (bass !== undefined && mod12(Math.min(...midi)) !== bass) return false;
  return [...heard].every((i) => allowed.includes(i)) && needed.every((i) => heard.has(i));
}

/** Lower is easier: near the nut, open strings, few fingers, no barre. */
function effort(frets, fingers, open, root, rootLowest) {
  const held = frets.filter((f) => f > 0);
  const used = new Set(fingers.filter((f) => f > 0)).size;
  const barre = held.length > used;
  const lowest = held.length ? Math.min(...held) : 0;
  const highest = held.length ? Math.max(...held) : 0;
  const inner = frets.slice(frets.findIndex((f) => f >= 0)).filter((f) => f < 0).length;
  const midi = frets.flatMap((fret, i) => (fret < 0 ? [] : [open[i] + fret]));
  const offRoot = rootLowest && mod12(Math.min(...midi)) !== root;
  const ringing = frets.filter((f) => f >= 0).length;
  return (
    highest * 1.5 + lowest * 0.5 + used + (barre ? 4 : 0) + (frets.includes(0) ? 0 : 3) + inner * 5 + (offRoot ? 8 : 0) - ringing
  );
}

function pick(positions, instrument, root, quality, { bass, limit, first }) {
  const seen = new Set();
  const fewest = quality[1].length > 2 ? 4 : 2;
  const lowest = bass ?? root;
  const [firstFrets, firstFingers] = first?.split(":") ?? [];
  return positions
    .map((p) => ({ frets: p.frets.map((f) => (f > 0 ? f + p.baseFret - 1 : f)), fingers: p.fingers }))
    .map((s) => uncross(instrument.rootLowest ? trimToBass(s, instrument.open, lowest) : s))
    .map((s) => (firstFingers && encode(s.frets) === firstFrets ? { ...s, fingers: decode(firstFingers) } : s))
    .filter(({ frets, fingers }) => {
      const id = encode(frets);
      if (seen.has(id) || frets.filter((f) => f >= 0).length < fewest) return false;
      if (Math.max(...frets) > MAX_FRET || !playable(frets, fingers)) return false;
      if (!matches(frets, instrument.open, root, quality, bass)) return false;
      seen.add(id);
      return true;
    })
    .map((s) => ({
      ...s,
      effort:
        encode(s.frets) === firstFrets
          ? -Infinity
          : effort(s.frets, s.fingers, instrument.open, lowest, instrument.rootLowest),
    }))
    .sort((a, b) => a.effort - b.effort)
    .slice(0, limit)
    .map((s) => `${encode(s.frets)}:${encode(s.fingers)}`);
}

const source = process.argv[2];
if (!source) {
  console.error("Usage: node scripts/import-chord-shapes.mjs <path to chords-db>");
  process.exit(1);
}
mkdirSync(OUT, { recursive: true });

for (const [id, instrument] of Object.entries(INSTRUMENTS)) {
  const db = JSON.parse(readFileSync(join(source, "lib", `${id}.json`), "utf8"));
  const found = new Map(Object.values(db.chords).flat().map((c) => [`${pitchClass(c.key)} ${c.suffix}`, c.positions]));

  const shapes = {};
  const missing = [];
  for (const [quality, spec] of Object.entries(QUALITIES)) {
    const wanted = [spec[0], spec[1], instrument.needed?.[quality] ?? spec[2]];
    shapes[quality] = NAMES.map((name, root) => {
      const first = instrument.first?.[quality]?.[root];
      const list = pick(found.get(`${root} ${spec[0]}`) ?? [], instrument, root, wanted, { limit: MAX_SHAPES, first });
      if (first && !list[0]?.startsWith(first.slice(0, instrument.open.length))) throw new Error(`${id} ${name} ${quality}: ${first} was not found`);
      if (!list.length) missing.push(`${name} ${quality}`);
      return list;
    });
  }

  const slash = {};
  if (instrument.rootLowest) {
    for (const [key, positions] of found) {
      const match = /^(\d+) (m?)\/([A-G][#b]?)$/.exec(key);
      if (!match) continue;
      const root = Number(match[1]);
      const bass = pitchClass(match[3]);
      const quality = match[2] ? "min" : "maj";
      const id = `${root}${match[2]}/${bass}`;
      const first = instrument.slashFirst[id];
      const [frets, fingers] = first?.split(":").map(decode) ?? [];
      const known = first ? [{ frets, fingers, baseFret: 1 }, ...positions] : positions;
      const list = pick(known, instrument, root, QUALITIES[quality], { bass, limit: MAX_SLASH_SHAPES, first });
      if (list.length) slash[id] = list;
    }
  }

  const file = join(OUT, `${id}.json`);
  writeFileSync(file, `${JSON.stringify({ version: VERSION, shapes, ...(instrument.rootLowest && { slash }) })}\n`);
  const count = Object.values(shapes).flat(2).length;
  console.log(`${id}: ${count} shapes, ${Object.values(slash).flat().length} with another bass. None for: ${missing.join(", ") || "-"}`);
}
copyFileSync(join(source, "LICENSE"), join(OUT, "LICENSE-chords-db.txt"));
