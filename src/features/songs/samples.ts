/** The highest rate worth keeping: chords live well below 10 kHz. */
export const TARGET_RATE = 22_050;

export interface Sound {
  samples: Float32Array;
  sampleRate: number;
}

const WINDOW_SECONDS = 0.05;
/** Quieter than this is a silent room or a muted input. */
const SILENCE = 0.002;

/** Index of the first sample where music starts, or -1 if there is none. */
export function soundStart({ samples, sampleRate }: Sound): number {
  const size = Math.max(1, Math.round(sampleRate * WINDOW_SECONDS));
  const levels: number[] = [];
  for (let at = 0; at + size <= samples.length; at += size) {
    let sum = 0;
    for (let i = at; i < at + size; i++) sum += samples[i] * samples[i];
    levels.push(Math.sqrt(sum / size));
  }
  const loud = [...levels].sort((a, b) => a - b)[Math.floor(levels.length * 0.9)] ?? 0;
  if (loud < SILENCE) return -1;
  // Two windows in a row, so a knock on the table isn't taken for the first beat.
  const threshold = Math.max(SILENCE, loud * 0.15);
  const first = levels.findIndex((l, i) => l > threshold && (levels[i + 1] ?? l) > threshold);
  return Math.max(0, first) * size;
}

/** Puts recorded pieces back together, letting go of each as it is copied. */
export function joinChunks(chunks: Int16Array[]): Float32Array {
  const samples = new Float32Array(chunks.reduce((n, c) => n + c.length, 0));
  let at = 0;
  for (let chunk = chunks.shift(); chunk; chunk = chunks.shift())
    for (let i = 0; i < chunk.length; i++) samples[at++] = chunk[i] / 32_767;
  return samples;
}

/** Half the memory of the numbers the browser hands over, with nothing lost that a chord needs. */
export function packChunk(chunk: Float32Array): Int16Array {
  const packed = new Int16Array(chunk.length);
  for (let i = 0; i < chunk.length; i++) packed[i] = Math.max(-1, Math.min(1, chunk[i])) * 32_767;
  return packed;
}
