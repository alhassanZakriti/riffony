/** The model's own sample rate and block length: every block of ten seconds is read on its own. */
export const RATE = 22050;
export const CHUNK = RATE * 10;
/** Sound kept on both sides of a block, for frames that reach over its edges. */
export const MARGIN = 4096;

/** Sound quieter than this over the whole song is taken as silence. */
const SILENCE = 1e-4;
const TARGET_LEVEL = 0.1;
const MAX_GAIN = 200;

export interface Chunk {
  index: number;
  /** Place of the block's first sample in the song, at `RATE`. */
  start: number;
  /** Samples in the block, without its margins. */
  length: number;
  /** The block with `MARGIN` samples before and after it, zero outside the song. */
  samples: Float32Array;
}

/** Zero crossings of the low-pass filter on each side. */
const LOBES = 12;
const STEPS = 64;

const cutoff = (rate: number) => 0.92 * Math.min(1, RATE / rate);
const reach = (rate: number) => Math.ceil(LOBES / cutoff(rate));

export const resampledLength = (length: number, rate: number) => Math.floor((length * RATE) / rate);

/** The part of the recording needed to work out samples `from` to `to` at `RATE`. */
export function sourceRange(from: number, to: number, rate: number, length: number): [number, number] {
  const clamp = (v: number) => Math.min(length, Math.max(0, v));
  return [
    clamp(Math.floor((from * rate) / RATE) - reach(rate)),
    clamp(Math.ceil((to * rate) / RATE) + reach(rate) + 1),
  ];
}

/**
 * Samples `from` to `to` of the song at `RATE`, by windowed sinc.
 * `input` is a part of the recording that begins at its sample `offset`.
 */
export function resample(input: Float32Array, offset: number, rate: number, from: number, to: number, gain = 1) {
  const fc = cutoff(rate);
  const half = reach(rate);
  const table = Float32Array.from({ length: (half + 1) * STEPS + 1 }, (_, i) => {
    const t = i / STEPS;
    const taper = 0.5 + 0.5 * Math.cos((Math.PI * Math.min(t, half)) / half);
    return gain * taper * (t === 0 ? fc : Math.sin(Math.PI * fc * t) / (Math.PI * t));
  });
  const out = new Float32Array(to - from);
  for (let i = 0; i < out.length; i++) {
    const centre = ((from + i) * rate) / RATE - offset;
    const first = Math.max(0, Math.ceil(centre - half));
    const last = Math.min(input.length - 1, Math.floor(centre + half));
    let sum = 0;
    for (let j = first; j <= last; j++) sum += input[j] * table[Math.round(Math.abs(j - centre) * STEPS)];
    out[i] = sum || 0;
  }
  return out;
}

/** Gain that brings a recording to the level the model learned from; 0 for silence. */
export function gainFor(samples: Float32Array) {
  let sum = 0;
  let count = 0;
  // Every seventh sample is plenty to know how loud a song is.
  for (let i = 0; i < samples.length; i += 7, count++) sum += samples[i] * samples[i] || 0;
  const level = Math.sqrt(sum / (count || 1));
  return level < SILENCE ? 0 : Math.min(MAX_GAIN, TARGET_LEVEL / level);
}
