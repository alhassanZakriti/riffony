import { CHORD_FORMULAS, mod12 } from "@/lib/chords/theory";
import type { Chord, Timeline } from "@/lib/chords/types";
import type { DrumVoice } from "@/lib/audio/sounds";
import { slug } from "./library-text";
import { spanAt } from "./timeline";

/*
 * How a song is strummed, and the drums and bass that go with it. One character for each step of a bar:
 *   D down   U up   X slap on the muted strings   - no strum
 *
 * These are common, simple ways people strum each song, not copies of what is played on the record.
 * NEEDS A GUITARIST'S CHECK, like the chords.
 */
export type Mark = "D" | "U" | "X" | "-";
type Feel = "rock" | "soft" | "shuffle" | "reggae" | "waltz" | "two" | "six";

export interface Groove {
  /** One bar. Its length says how finely the bar is counted. */
  strum: string;
  feel: Feel;
  /** Beats in a bar. 6/8 is counted in two. */
  beats: number;
  /** Written for this song, rather than picked to suit its time and speed. */
  own: boolean;
}

const EASY = "D-DU-UDU";
const SLOW = "D---D-DU-UDUD-DU";
const DOWNS = "DDDDDDDD";
const OFFBEATS = "-D-D-D-D";

const SONGS: Record<string, [strum: string, feel: Feel]> = {
  "comfortably-numb": ["D---D-DU-UDUD-DU", "soft"],
  "another-brick-in-the-wall-part-2": ["D-X-D-XU", "rock"],
  "here-comes-the-sun": ["D-DU-UDU", "soft"],
  "paint-it-black": ["D-DUDUDU", "rock"],
  "when-the-sun-hits": ["D-DUDUDUD-DUDUDU", "rock"],
  "angie": ["D---D-DU-UDUD-DU", "soft"],
  "time": ["D-XU-UXU", "rock"],
  "wild-horses": ["D---D-DU-UDUD-DU", "soft"],
  "breathe": ["D---D-DU-UDUD-DU", "soft"],
  "dagger": ["D---D---D---D-DU", "soft"],
  "i-cant-get-no-satisfaction": [DOWNS, "rock"],
  "honky-tonk-women": ["D-XU-UXU", "rock"],
  "beast-of-burden": ["D-XU-UXU", "soft"],
  "yesterday": ["D-D-D-DU", "soft"],
  "help": ["D-DUDUDU", "rock"],
  "hotel-california": ["D---D-DU-UDUD-DU", "soft"],
  "losing-my-religion": ["D-DUDUDU", "rock"],
  "just-like-heaven": ["D-DUDUDU", "rock"],
  "heart-of-gold": ["D---D---D-DUD-DU", "soft"],
  "canon-in-d": ["D-D-DUDU", "soft"],
  "johnny-b-goode": [DOWNS, "rock"],
  "hound-dog": [DOWNS, "shuffle"],
  "rock-around-the-clock": [DOWNS, "shuffle"],
  "blue-suede-shoes": [DOWNS, "shuffle"],
  "tutti-frutti": [DOWNS, "rock"],
  "whole-lotta-shakin-goin-on": [DOWNS, "shuffle"],
  "be-bop-a-lula": ["D-X-D-X-", "shuffle"],
  "no-particular-place-to-go": [DOWNS, "shuffle"],
  "jailhouse-rock": [DOWNS, "shuffle"],
  "great-balls-of-fire": [DOWNS, "rock"],
  "la-bamba": ["D-DUDUDU", "rock"],
  "twist-and-shout": ["D-DUDUDU", "rock"],
  "stand-by-me": ["D-XU-UXU", "soft"],
  "runaway": ["D-DUDUDU", "rock"],
  "love-me-tender": ["D-D-D-DU", "soft"],
  "eight-days-a-week": ["D-DU-UDU", "shuffle"],
  "let-it-be": ["D---D---D---D-DU", "soft"],
  "hey-jude": ["D---D-DUD---D-DU", "soft"],
  "bad-moon-rising": ["D-DUD-DU", "rock"],
  "brown-eyed-girl": ["D-XU-UXU", "rock"],
  "knockin-on-heavens-door": ["D---D-DUD---D-DU", "soft"],
  "a-horse-with-no-name": ["D-DU-UDU", "soft"],
  "dreams": ["D-XU-UXU", "rock"],
  "sweet-child-o-mine": ["D-DUDUDU", "rock"],
  "i-love-rock-n-roll": ["D-D-D-DU", "rock"],
  "whats-up": ["D---D-DU-UDUDUDU", "rock"],
  "zombie": ["D-DU-UDUD-DU-UDU", "rock"],
  "wish-you-were-here": ["D---D-DU-UDUD-DU", "soft"],
  "stairway-to-heaven": ["D-DUDUDUD-DUDUDU", "rock"],
  "creep": ["D---D---D-DU-UDU", "rock"],
  "wonderwall": ["D---D---D-DUDUDU", "rock"],
  "good-riddance-time-of-your-life": ["D---D-DU-UDUD-DU", "soft"],
  "chasing-cars": [DOWNS, "rock"],
  "take-me-home-country-roads": ["D---D-DU-UDUD-DU", "soft"],
  "no-woman-no-cry": [OFFBEATS, "reggae"],
  "three-little-birds": [OFFBEATS, "reggae"],
  "one-love": [OFFBEATS, "reggae"],
  "im-yours": ["D-DUX-DUD-DUX-DU", "reggae"],
  "hey-soul-sister": ["D-DU-UDUD-DU-UDU", "rock"],
  "riptide": ["D-D-DUDU", "rock"],
  "counting-stars": ["D-DUXUDU", "rock"],
  "thinking-out-loud": ["D-DUX-DUD-DUX-DU", "soft"],
  "perfect": ["D--D-U", "six"],
};

/** The way to strum a song whose time is known. */
export function grooveFor(title: string, meter: { name: string; beats: number }, bpm: number | null): Groove {
  const { beats, name } = meter;
  const own = SONGS[slug(title)];
  if (own && own[0].length % beats === 0 && (own[1] === "six") === (name === "6/8")) return { strum: own[0], feel: own[1], beats, own: true };
  if (name === "6/8") return { strum: "D--D-U", feel: "six", beats, own: false };
  if (beats === 3) return { strum: "D-DUDU", feel: "waltz", beats, own: false };
  if (beats === 2) return { strum: "D-DU", feel: "two", beats, own: false };
  if (beats !== 4) return { strum: "D-".repeat(beats), feel: "soft", beats, own: false };
  return (bpm ?? 100) < 85 ? { strum: SLOW, feel: "soft", beats, own: false } : { strum: EASY, feel: "rock", beats, own: false };
}

const barMsOf = (timeline: Timeline, groove: Groove) => (groove.beats * 60_000) / (timeline.bpm ?? 100);

/** The count under each step, such as 1 & 2 & or 1 e & a. */
export function countsOf({ strum, beats }: Groove): string[] {
  const each = strum.length / beats;
  const between = each === 4 ? ["e", "&", "a"] : each === 3 ? ["2", "3"] : ["&"];
  return Array.from(strum, (_, i) => {
    if (each === 3) return String(i + 1);
    return i % each ? between[(i % each) - 1] : String(i / each + 1);
  });
}

/** Swung songs play every second step late. */
const stepMs = (groove: Groove, i: number, length: number) => (i + (groove.feel === "shuffle" && i % 2 ? 1 / 3 : 0)) * length;

/** One bar as it is played: the pattern, plus a strum wherever the chord changes and nothing where there is no chord. */
export function barMarks(timeline: Timeline, groove: Groove, bar: number): Mark[] {
  const barMs = barMsOf(timeline, groove);
  const length = barMs / groove.strum.length;
  const { spans } = timeline;
  return Array.from(groove.strum, (mark, i) => {
    const middle = bar * barMs + (i + 0.5) * length;
    const span = spans[spanAt(spans, middle)];
    if (!span?.chord || middle >= span.endMs) return "-";
    const begins = middle - span.startMs < length;
    return begins && (mark === "-" || mark === "X") && groove.feel !== "reggae" ? "D" : (mark as Mark);
  });
}

/** Which bar and which step of it a moment falls in. */
export function stepAt(timeline: Timeline, groove: Groove, ms: number) {
  const barMs = barMsOf(timeline, groove);
  const bar = Math.max(0, Math.floor((ms + 1) / barMs));
  const into = ms + 1 - bar * barMs;
  let step = 0;
  while (step + 1 < groove.strum.length && stepMs(groove, step + 1, barMs / groove.strum.length) <= into) step++;
  return { bar, step };
}

export type BandHit =
  | { ms: number; part: "strum"; mark: "D" | "U" | "X"; chord: Chord; holdMs: number }
  | { ms: number; part: "bass"; midi: number; holdMs: number }
  | { ms: number; part: "drum"; voice: DrumVoice; level: number };

type Beat = [beat: number, voice: DrumVoice, level: number];
const hats = (beats: number, each: number, level: number): Beat[] =>
  Array.from({ length: beats * each }, (_, i) => [i / each, "hat", i % each ? level * 0.6 : level]);

function drumsOf({ feel, beats }: Groove, bar: number): Beat[] {
  const crash: Beat[] = bar % 8 === 0 ? [[0, "crash", 0.5]] : [];
  const odd = bar % 2 === 1;
  switch (feel) {
    case "rock": {
      const fill = bar % 8 === 7;
      return [
        ...crash, ...hats(beats, 2, 0.8), [0, "kick", 1], [2, "kick", 0.9], [odd ? 1.5 : 2.5, "kick", 0.65], [1, "snare", 0.8], [3, "snare", 0.8],
        ...(fill ? ([[3.25, "snare", 0.45], [3.5, "snare", 0.6], [3.75, "snare", 0.75]] as Beat[]) : []),
      ];
    }
    case "soft":
      return [...hats(beats, 2, 0.5), [0, "kick", 0.8], ...(beats > 2 ? ([[2.5, "kick", 0.55]] as Beat[]) : []),
        ...Array.from({ length: Math.floor(beats / 2) }, (_, i): Beat => [i * 2 + 1, "rim", 0.9])];
    case "shuffle":
      return [...crash, ...Array.from({ length: beats }, (_, i): Beat[] => [[i, "hat", 0.8], [i + 2 / 3, "hat", 0.45], [i, i % 2 ? "snare" : "kick", i % 2 ? 0.75 : 0.9]]).flat()];
    case "reggae":
      return [...hats(beats, 2, 0.6), [2, "kick", 0.95], [2, "rim", 1], ...(odd ? ([[3.5, "rim", 0.5]] as Beat[]) : [])];
    case "waltz":
      return [...hats(beats, 1, 0.6), [0, "kick", 0.85], [1, "rim", 0.6], [2, "rim", 0.7]];
    case "two":
      return [...hats(beats, 2, 0.6), [0, "kick", 0.9], [1, "snare", 0.6]];
    case "six":
      return [...hats(beats, 3, 0.6), [0, "kick", 0.9], [1, "snare", 0.7], ...(odd ? ([[5 / 3, "kick", 0.55]] as Beat[]) : [])];
  }
}

/** Where the bass plays, which step of the chord it takes, and for how many beats. */
type Step = "root" | "third" | "fifth" | "top";
function bassOf({ feel, beats }: Groove): [beat: number, step: Step, length: number][] {
  switch (feel) {
    case "rock":
      return [[0, "root", 1.4], [1.5, "root", 0.45], [2, "root", 1.4], [3.5, "fifth", 0.45]];
    case "soft":
      return beats === 4 ? [[0, "root", 1.8], [2, "root", 1.4], [3.5, "fifth", 0.45]] : [[0, "root", beats * 0.9]];
    case "shuffle":
      return [[0, "root", 0.9], [1, "third", 0.9], [2, "fifth", 0.9], [3, "top", 0.9]];
    case "reggae":
      return [[0, "root", 0.9], [1.5, "root", 0.4], [2, "fifth", 0.8], [3, "third", 0.8]];
    case "waltz":
      return [[0, "root", 1.8], [2, "fifth", 0.8]];
    case "two":
      return [[0, "root", 0.9], [1, "fifth", 0.8]];
    case "six":
      return [[0, "root", 0.95], [1, "root", 0.6], [5 / 3, "fifth", 0.3]];
  }
}

const LOW_E = 28;
export function bassNote(chord: Chord, step: Step): number {
  const has = CHORD_FORMULAS[chord.quality].intervals.map(mod12);
  const pick = (...from: number[]) => from.find((i) => has.includes(i)) ?? 0;
  const steps: Record<Step, number> = {
    root: chord.bass === undefined ? 0 : mod12(chord.bass - chord.root),
    third: pick(4, 3, 5, 2, 7),
    fifth: pick(7, 6, 8),
    // The walk up of rock and roll ends on the sixth, or on the seventh of a minor or seventh chord.
    top: has.includes(3) || has.includes(10) ? 10 : 9,
  };
  return LOW_E + mod12(chord.root + steps[step] - LOW_E);
}

/** Everything the band plays between two points of a song, in order. */
export function bandHits(timeline: Timeline, groove: Groove, fromMs: number, toMs: number, withBand: boolean): BandHit[] {
  const { spans } = timeline;
  const barMs = barMsOf(timeline, groove);
  const beatMs = barMs / groove.beats;
  const chordAt = (ms: number) => {
    const span = spans[spanAt(spans, ms + 1)];
    return span?.chord && ms + 1 < span.endMs ? span : null;
  };
  const hits: BandHit[] = [];
  const strums: { ms: number; mark: Mark }[] = [];
  for (let bar = Math.floor((fromMs + 1) / barMs); bar * barMs < toMs - 1; bar++) {
    const at = bar * barMs;
    barMarks(timeline, groove, bar).forEach((mark, i) => {
      if (mark !== "-") strums.push({ ms: at + stepMs(groove, i, barMs / groove.strum.length), mark });
    });
    if (!withBand) continue;
    for (const [beat, voice, level] of drumsOf(groove, bar)) hits.push({ ms: at + beat * beatMs, part: "drum", voice, level });
    const bass = bassOf(groove);
    for (const [i, [beat, step, length]] of bass.entries()) {
      const ms = at + beat * beatMs;
      const span = chordAt(ms);
      if (!span?.chord) continue;
      // A new chord is announced by its own lowest note.
      const fresh = i === 0 || chordAt(at + bass[i - 1][0] * beatMs) !== span;
      hits.push({ ms, part: "bass", midi: bassNote(span.chord, fresh ? "root" : step), holdMs: Math.min(length * beatMs, span.endMs - ms) });
    }
  }
  strums.forEach(({ ms, mark }, i) => {
    const span = chordAt(ms);
    if (span?.chord && mark !== "-")
      hits.push({ ms, part: "strum", mark, chord: span.chord, holdMs: Math.min(strums[i + 1]?.ms ?? toMs, span.endMs) - ms });
  });
  return hits.filter((h) => h.ms >= fromMs - 1 && h.ms < toMs - 1).sort((a, b) => a.ms - b.ms);
}

/* The strings of a guitar */

const STRINGS = [40, 45, 50, 55, 59, 64];
/** Frets up the neck to look for a note. A few rich chords need the longer reach. */
const REACHES = [4, 5];

const known = new Map<string, number[]>();

function voice(chord: Chord, reach: number) {
  const { intervals, essential } = CHORD_FORMULAS[chord.quality];
  const tones = intervals.map((i) => mod12(chord.root + i));
  const needed = essential.map((i) => mod12(chord.root + i));
  const low = mod12(chord.bass ?? chord.root);
  const on = (open: number, wanted: number[]) =>
    Array.from({ length: reach + 1 }, (_, fret) => open + fret).filter((midi) => wanted.includes(mod12(midi)));
  const first = STRINGS.findIndex((open) => on(open, [low]).length > 0);
  let ways = [on(STRINGS[first], [low]).slice(0, 1)];
  for (const open of STRINGS.slice(first + 1)) {
    const can = on(open, tones);
    // A string with nothing higher to add is left out.
    ways = ways.flatMap((way) => [way, ...can.filter((midi) => midi > way[way.length - 1]).map((midi) => [...way, midi])]);
  }
  const lacks = (way: number[], wanted: number[]) => wanted.filter((t) => !way.some((midi) => mod12(midi) === t)).length;
  /** Low is good: first the notes that make the chord what it is, then the others, a full sound, and an easy reach. */
  const cost = (way: number[]) =>
    lacks(way, needed) * 1e6 + lacks(way, tones) * 1e5 - way.length * 1e3 + way.reduce((sum, midi) => sum + midi, 0);
  const notes = ways.reduce((a, b) => (cost(b) < cost(a) ? b : a));
  return { notes, whole: lacks(notes, needed) === 0 };
}

/** What the strings sound when a chord is strummed: from its lowest note up, every note of it, as near the nut as they go. */
export function guitarNotes(chord: Chord): number[] {
  const key = [chord.root, chord.quality, chord.bass].join();
  let notes = known.get(key);
  if (!notes) {
    const found = REACHES.map((reach) => voice(chord, reach));
    notes = (found.find((v) => v.whole) ?? found[0]).notes;
    known.set(key, notes);
  }
  return notes;
}
