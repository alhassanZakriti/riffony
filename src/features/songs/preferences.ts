import type { ChordInstrumentId } from "@/lib/chords/types";

export const INSTRUMENTS: { id: ChordInstrumentId; name: string; capo: boolean }[] = [
  { id: "guitar", name: "Guitar", capo: true },
  { id: "piano", name: "Piano", capo: false },
  { id: "ukulele", name: "Ukulele", capo: true },
  { id: "bass", name: "Bass", capo: false },
  { id: "mandolin", name: "Mandolin", capo: true },
  { id: "banjo", name: "Banjo", capo: true },
];

const INSTRUMENT_KEY = "riffony-songs-instrument";
const BAND_KEY = "riffony-songs-band";
const PRACTICE_KEY = "riffony-songs-practice";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Nothing to do: the choice lasts until the page closes.
  }
}

export const rememberedInstrument = (): ChordInstrumentId =>
  INSTRUMENTS.find((i) => i.id === read(INSTRUMENT_KEY))?.id ?? "guitar";

export const rememberInstrument = (id: ChordInstrumentId) => write(INSTRUMENT_KEY, id);

/** Drums and bass, on until someone turns them off. */
export const rememberedBand = () => read(BAND_KEY) !== "off";
export const rememberBand = (on: boolean) => write(BAND_KEY, on ? "on" : "off");

/** How someone plays one song. Kept apart from the song, so starter songs have it too. */
export interface Practice {
  capo: number;
  /** Half steps up or down. */
  steps: number;
  speed: number;
  /** How far into its video the first chord comes. */
  videoStartMs: number;
}

export const SPEEDS = [0.5, 0.75, 1];
const USUAL: Practice = { capo: 0, steps: 0, speed: 1, videoStartMs: 0 };
/** Songs remembered, latest last, so this never grows without end. */
const MOST = 300;

function readAll(): [string, Partial<Practice>][] {
  try {
    const all: unknown = JSON.parse(read(PRACTICE_KEY) ?? "[]");
    return Array.isArray(all) ? all.filter((e) => Array.isArray(e) && typeof e[1] === "object" && e[1]) : [];
  } catch {
    return [];
  }
}

export function practiceFor(songId: string): Practice {
  const saved = readAll().find(([id]) => id === songId)?.[1] ?? {};
  const whole = (value: unknown, low: number, high: number) =>
    Number.isInteger(value) && (value as number) >= low && (value as number) <= high ? (value as number) : 0;
  return {
    capo: whole(saved.capo, 0, 7),
    steps: whole(saved.steps, -6, 6),
    speed: SPEEDS.includes(saved.speed!) ? saved.speed! : USUAL.speed,
    videoStartMs: whole(saved.videoStartMs, -3_600_000, 3_600_000),
  };
}

export function rememberPractice(songId: string, practice: Practice) {
  const others = readAll().filter(([id]) => id !== songId);
  const changed = (Object.keys(USUAL) as (keyof Practice)[]).some((k) => practice[k] !== USUAL[k]);
  write(PRACTICE_KEY, JSON.stringify(changed ? [...others, [songId, practice]].slice(-MOST) : others));
}
