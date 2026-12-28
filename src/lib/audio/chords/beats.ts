import { MARGIN, RATE, type Chunk } from "./chunks";
import { Spectra } from "./fft";

const SIZE = 2048;
const HOP = 256;
const FPS = RATE / HOP;
const BANDS = 24;
const TOP_BIN = 512;
const MIN_BPM = 50;
const MAX_BPM = 200;

export interface Beats {
  /** Null where no steady beat is heard; the beats are then empty. */
  bpm: number | null;
  /** Seconds. */
  times: number[];
}

/** Finds the beat from sudden rises in loudness: tempo by autocorrelation, then the best path of beats (Ellis, 2007). */
export class BeatTracker {
  private readonly spectra = new Spectra(SIZE, TOP_BIN);
  private readonly rises: number[] = [];
  private readonly band = Int32Array.from({ length: TOP_BIN }, (_, k) =>
    Math.min(BANDS - 1, Math.floor((BANDS * Math.log2(1 + k / 12)) / Math.log2(1 + TOP_BIN / 12))),
  );
  private previous: Float64Array | null = null;

  /** Takes the song's blocks in order. */
  push({ start, length, samples }: Chunk) {
    const centres: number[] = [];
    for (let at = this.rises.length * HOP; at < start + length; at += HOP) centres.push(at - start + MARGIN);
    for (const magnitudes of this.spectra.at(samples, centres)) {
      const now = new Float64Array(BANDS);
      for (let k = 1; k < TOP_BIN; k++) now[this.band[k]] += magnitudes[k] ** 2;
      let rise = 0;
      for (let b = 0; b < BANDS; b++) {
        now[b] = Math.log(1 + 15 * Math.sqrt(now[b]));
        if (this.previous) rise += Math.max(0, now[b] - this.previous[b]);
      }
      this.rises.push(rise);
      this.previous = now;
    }
  }

  finish(): Beats {
    return findBeats(this.rises, FPS);
  }
}

const NONE: Beats = { bpm: null, times: [] };

export function findBeats(rises: number[], fps: number): Beats {
  const onsets = aboveAverage(rises, Math.round(fps / 2));
  const frames = onsets.length;
  const longest = Math.ceil((60 * fps) / MIN_BPM);
  if (frames < 4 * longest) return NONE;

  const autocorrelation = (lag: number) => {
    let sum = 0;
    for (let t = lag; t < frames; t++) sum += onsets[t] * onsets[t - lag];
    return sum / (frames - lag);
  };
  const strength = Float64Array.from({ length: 2 * longest + 2 }, (_, lag) => (lag ? autocorrelation(lag) : 0));
  let period = 0;
  let best = 0;
  for (let lag = Math.floor((60 * fps) / MAX_BPM); lag <= longest; lag++) {
    // People tap most songs somewhere around 105 beats a minute.
    const prior = Math.exp(-0.5 * (Math.log2((60 * fps) / lag / 105) / 0.6) ** 2);
    const twice = Math.max(strength[2 * lag - 1], strength[2 * lag], strength[2 * lag + 1]);
    const score = prior * (strength[lag] + 0.5 * twice + 0.25 * autocorrelation(4 * lag));
    if (score > best) {
      best = score;
      period = lag;
    }
  }
  if (!period) return NONE;

  const path = bestPath(onsets, period);
  const gaps = path.slice(1).map((t, i) => t - path[i]);
  const middle = [...gaps].sort((a, b) => a - b)[gaps.length >> 1];
  const steady = gaps.filter((gap) => Math.abs(gap - middle) < 0.1 * middle);
  // Beats that keep moving, or that miss the onsets, say the song has no pulse we can follow.
  const onBeat = path.reduce((sum, t) => sum + Math.max(onsets[t - 1] ?? 0, onsets[t], onsets[t + 1] ?? 0), 0);
  if (path.length < 8 || steady.length < MIN_STEADY * gaps.length || onBeat / path.length < MIN_ON_BEAT) return NONE;
  return { bpm: (60 * fps * steady.length) / steady.reduce((a, b) => a + b, 0), times: path.map((t) => t / fps) };
}

/** Mean onset strength on the beats; onsets themselves have a mean square of 1. */
const MIN_ON_BEAT = 3;
/** Share of beats that keep the tempo. Noise reaches about 0.8, music with a pulse nearly 1. */
const MIN_STEADY = 0.9;

/** What stands out from the second around it, scaled to a mean square of 1. */
function aboveAverage(values: number[], reach: number) {
  const sums = new Float64Array(values.length + 1);
  values.forEach((v, i) => (sums[i + 1] = sums[i] + v));
  const out = Float64Array.from(values, (v, i) => {
    const from = Math.max(0, i - reach);
    const to = Math.min(values.length, i + reach);
    return Math.max(0, v - (sums[to] - sums[from]) / (to - from));
  });
  const scale = Math.sqrt(out.reduce((sum, v) => sum + v * v, 0) / (out.length || 1)) || 1;
  return out.map((v) => v / scale);
}

/** Frames of the beats that best meet the onsets while keeping close to the period. */
function bestPath(onsets: Float64Array, period: number) {
  const frames = onsets.length;
  const near = (t: number) => onsets[t] ?? 0;
  const score = new Float64Array(frames);
  const from = new Int32Array(frames).fill(-1);
  const cost = Float64Array.from({ length: 2 * period + 1 }, (_, gap) => -100 * Math.log(gap / period) ** 2);
  for (let t = 0; t < frames; t++) {
    let best = 0;
    for (let gap = period >> 1; gap <= 2 * period && gap <= t; gap++) {
      const value = score[t - gap] + cost[gap];
      if (value > best) {
        best = value;
        from[t] = t - gap;
      }
    }
    score[t] = best + near(t) + 0.6 * (near(t - 1) + near(t + 1)) + 0.2 * (near(t - 2) + near(t + 2));
  }
  let last = frames - 1;
  for (let t = Math.max(0, frames - period); t < frames; t++) if (score[t] > score[last]) last = t;
  const path: number[] = [];
  for (let t = last; t >= 0; t = from[t]) path.push(t);
  return path.reverse();
}
