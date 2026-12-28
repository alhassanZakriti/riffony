import type { Chord, ChordSpan } from "@/lib/chords/types";
import type { Beats } from "./beats";
import { MARGIN, RATE, type Chunk } from "./chunks";
import { Spectra } from "./fft";
import { keyOf } from "./key";
import type { ChordReader } from "./reader";
import { smoothPath } from "./viterbi";

const SIZE = 8192;
const HOP = 2048;
const FPS = RATE / HOP;
const TOP_BIN = Math.floor((4300 * SIZE) / RATE);
/** MIDI notes that are looked for, and semitone bands that also hold their overtones. */
const LOWEST = 28;
const NOTES = 68;
const BANDS = NOTES + 12;
const OVERTONE = 0.6;
const ROUNDS = 30;

const BASS_WEIGHT = 0.45;
const SEVENTH_COST = 0.04;
const IN_KEY = 0.03;
const CHANGE = 0.25;

const QUALITIES = [
  { quality: "maj", tones: [0, 4, 7] },
  { quality: "min", tones: [0, 3, 7] },
  { quality: "7", tones: [0, 4, 7, 10] },
  { quality: "maj7", tones: [0, 4, 7, 11] },
  { quality: "m7", tones: [0, 3, 7, 10] },
] as const;

interface State {
  chord: Chord;
  tones: number[];
  template: Float64Array;
}

const STATES: State[] = Array.from({ length: 12 }, (_, root) =>
  QUALITIES.map(({ quality, tones }) => {
    const template = new Float64Array(12);
    tones.forEach((tone, i) => (template[(root + tone) % 12] = i === 3 ? 0.75 : 1));
    return {
      chord: { root, quality },
      tones: tones.map((tone) => (root + tone) % 12),
      template: unit(template),
    };
  }),
).flat();
const SILENT = STATES.length;

/** Weight of each looked-for note in the chord and in the bass. */
const TREBLE = Float64Array.from({ length: NOTES }, (_, i) => {
  const note = LOWEST + i;
  if (note < 54) return Math.max(0, (note - 44) / 10);
  return note < 76 ? 1 : Math.max(0.15, 1 - (note - 76) / 12);
});
const BASS = Float64Array.from({ length: NOTES }, (_, i) => Math.min(1, Math.max(0, 1 - (LOWEST + i - 48) / 10)));

/**
 * Chords without the model: finds the notes in each frame, then compares them with chord templates beat by beat.
 * Clearly less accurate, so only used when the model can't load.
 */
export class TemplateReader implements ChordReader {
  private readonly spectra = new Spectra(SIZE, TOP_BIN);
  private readonly notes: Float32Array[] = [];
  private readonly loudness: number[] = [];
  private tuneCos = 0;
  private tuneSin = 0;

  async push({ start, length, samples }: Chunk) {
    const centres: number[] = [];
    for (let at = this.notes.length * HOP; at < start + length; at += HOP) centres.push(at - start + MARGIN);
    const frames = this.spectra.at(samples, centres);
    for (const frame of frames) this.listenForTuning(frame);
    const bands = semitoneBands(Math.atan2(this.tuneSin, this.tuneCos) / (2 * Math.PI));
    for (const frame of frames) {
      this.loudness.push(Math.sqrt(frame.reduce((sum, v) => sum + v * v, 0)));
      this.notes.push(findNotes(frame, bands));
    }
  }

  /** Adds up how far spectral peaks lie from the nearest semitone. */
  private listenForTuning(frame: Float32Array) {
    const from = Math.ceil((110 * SIZE) / RATE);
    const to = Math.floor((1400 * SIZE) / RATE);
    let peak = 0;
    for (let k = from; k < to; k++) peak = Math.max(peak, frame[k]);
    for (let k = from; k < to; k++) {
      if (frame[k] <= 0.08 * peak || frame[k] <= frame[k - 1] || frame[k] < frame[k + 1]) continue;
      const [a, b, c] = [frame[k - 1], frame[k], frame[k + 1]].map((v) => Math.log(v + 1e-9));
      const centre = k + (0.5 * (a - c)) / (a - 2 * b + c || -1);
      const angle = 2 * Math.PI * 12 * Math.log2((centre * RATE) / SIZE / 440);
      this.tuneCos += Math.sqrt(frame[k]) * Math.cos(angle);
      this.tuneSin += Math.sqrt(frame[k]) * Math.sin(angle);
    }
  }

  finish(durationMs: number, beats: Beats): ChordSpan[] {
    const edges = segmentEdges(beats.times, durationMs / 1000);
    const loud = [...this.loudness].sort((a, b) => a - b)[Math.floor(this.loudness.length * 0.9)] || 1;
    const segments = edges.slice(1).map((end, i) => this.segment(edges[i], end, loud));
    const first = this.decode(segments, edges, null);
    const key = keyOf(first);
    if (!key) return first;
    const scale = key.mode === "major" ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10, 11];
    return this.decode(segments, edges, new Set(scale.map((step) => (key.root + step) % 12)));
  }

  private segment(from: number, to: number, loud: number) {
    const middle = ((from + to) / 2) * FPS;
    const reach = Math.max(0.75, ((to - from) / 2) * FPS);
    const treble = new Float64Array(12);
    const bass = new Float64Array(12);
    let level = 0;
    let weights = 0;
    const last = Math.min(this.notes.length - 1, Math.ceil(middle + reach));
    for (let t = Math.max(0, Math.floor(middle - reach)); t <= last; t++) {
      const weight = Math.max(0, 1 - Math.abs(t - middle) / (reach + 1));
      weights += weight;
      level += weight * this.loudness[t];
      for (let i = 0; i < NOTES; i++) {
        treble[(LOWEST + i) % 12] += weight * this.notes[t][i] * TREBLE[i];
        bass[(LOWEST + i) % 12] += weight * this.notes[t][i] * BASS[i];
      }
    }
    return { treble: unit(treble), bass: unit(bass), level: level / (weights || 1) / loud };
  }

  private decode(segments: ReturnType<TemplateReader["segment"]>[], edges: number[], scale: Set<number> | null) {
    const count = STATES.length + 1;
    const scores = new Float32Array(segments.length * count);
    segments.forEach(({ treble, bass, level }, s) => {
      STATES.forEach(({ tones, template }, i) => {
        let score = template.reduce((sum, v, pc) => sum + v * treble[pc], 0);
        score += BASS_WEIGHT * (bass[tones[0]] + 0.45 * (bass[tones[1]] + bass[tones[2]]));
        if (tones.length > 3) score += BASS_WEIGHT * 0.3 * bass[tones[3]] - SEVENTH_COST;
        if (scale) score += (IN_KEY * tones.filter((pc) => scale.has(pc)).length) / tones.length;
        scores[s * count + i] = 0.9 * score;
      });
      scores[s * count + SILENT] = level < 0.06 ? 2 : 0.4;
    });
    return Array.from(smoothPath(scores, count, CHANGE), (state, s): ChordSpan => {
      const row = scores.subarray(s * count, (s + 1) * count);
      const rival = row.reduce((top, v, i) => (STATES[i]?.chord.root !== STATES[state]?.chord.root ? Math.max(top, v) : top), 0);
      return {
        startMs: edges[s] * 1000,
        endMs: edges[s + 1] * 1000,
        chord: STATES[state]?.chord ?? null,
        confidence: Math.min(1, Math.max(0, 0.4 + 1.5 * (row[state] - rival))),
      };
    });
  }
}

function unit(values: Float64Array) {
  const length = Math.hypot(...values) || 1;
  return values.map((v) => v / length);
}

/** Beats carried on to both ends of the song, or half seconds where there is no beat. */
function segmentEdges(beats: number[], duration: number) {
  if (beats.length < 2) return [...Array.from({ length: Math.ceil(duration * 2) }, (_, i) => i / 2), duration];
  const period = (beats[beats.length - 1] - beats[0]) / (beats.length - 1);
  const edges = [...beats];
  while (edges[0] > period) edges.unshift(edges[0] - period);
  while (duration - edges[edges.length - 1] > period) edges.push(edges[edges.length - 1] + period);
  return [0, ...edges.filter((edge) => edge > 0.02 && edge < duration - 0.02), duration];
}

type Bands = [bin: number, weight: number][][];

function semitoneBands(tuning: number): Bands {
  return Array.from({ length: BANDS }, (_, i) => {
    const centre = (440 * 2 ** ((LOWEST + i + tuning - 69) / 12) * SIZE) / RATE;
    const width = Math.max(1.3, centre * (2 ** (0.5 / 12) - 1));
    const band: Bands[number] = [];
    for (let k = Math.max(1, Math.ceil(centre - width)); k <= centre + width && k < TOP_BIN; k++)
      band.push([k, 1 - Math.abs(k - centre) / width]);
    const sum = band.reduce((total, [, weight]) => total + weight, 0) || 1;
    return band.map(([k, weight]) => [k, weight / sum]);
  });
}

/** What each note with its overtones looks like in the bands, and how alike two notes look. */
const NOTE_BANDS = Array.from({ length: NOTES }, (_, note) => {
  const bands = new Float64Array(BANDS);
  for (let h = 1; h <= 12; h++) {
    const band = Math.round(note + 12 * Math.log2(h));
    if (band < BANDS) bands[band] += OVERTONE ** (h - 1);
  }
  return unit(bands);
});
const ALIKE = NOTE_BANDS.map((a) => Float64Array.from(NOTE_BANDS, (b) => a.reduce((sum, v, i) => sum + v * b[i], 0)));

/** Strength of each note, by non-negative least squares over the notes' overtones. */
function findNotes(frame: Float32Array, bands: Bands): Float32Array {
  const levels = bands.map((band) => band.reduce((sum, [k, weight]) => sum + weight * frame[k], 0));
  // Keep what stands out from the octave and a half around it, evened out between loud and quiet parts.
  const clear = levels.map((level, i) => {
    const around = levels.slice(Math.max(0, i - 9), i + 10);
    const mean = around.reduce((a, b) => a + b, 0) / around.length;
    const spread = Math.sqrt(around.reduce((sum, v) => sum + (v - mean) ** 2, 0) / around.length);
    return level > mean ? (level - mean) / (spread + 1e-9) ** 0.7 : 0;
  });
  const target = NOTE_BANDS.map((shape) => shape.reduce((sum, v, i) => sum + v * clear[i], 0));
  const notes = Float32Array.from(target);
  for (let round = 0; round < ROUNDS; round++) {
    for (let p = 0; p < NOTES; p++) {
      let left = target[p];
      for (let q = 0; q < NOTES; q++) left -= ALIKE[p][q] * notes[q];
      notes[p] = Math.max(0, notes[p] + left / ALIKE[p][p]);
    }
  }
  return notes;
}
