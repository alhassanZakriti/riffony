import type { ChordSpan } from "@/lib/chords/types";
import { CHUNK, MARGIN, RATE, type Chunk } from "./chunks";
import { BINS, FLOOR, HOP, LogCqt } from "./cqt";
import type { ChordReader } from "./reader";
import { smoothPath } from "./viterbi";
import { CLASS_CHORDS, CLASSES, OTHER, sameChord } from "./vocabulary";

/** Frames the model reads at once: exactly one block. */
export const FRAMES = Math.floor(CHUNK / HOP) + 1;
const FRAME_MS = ((CHUNK / RATE) * 1000) / FRAMES;
/** Cost of a chord change, in natural log units. */
const CHANGE = 4;

/** Takes `FRAMES` frames of `BINS` values and gives `CLASSES` scores for each frame. */
export type RunModel = (frames: Float32Array) => Promise<Float32Array>;

/** Classes that end up as the same chord in the app, whose chances add up. */
const TWINS = CLASS_CHORDS.map((chord) =>
  CLASS_CHORDS.flatMap((other, i) => (i !== OTHER && sameChord(chord, other) ? [i] : [])),
);

export class ModelReader implements ChordReader {
  private readonly cqt = new LogCqt();
  private readonly blocks: Float32Array[] = [];

  constructor(private readonly run: RunModel) {}

  async push({ samples, length }: Chunk) {
    const input = new Float32Array(FRAMES * BINS).fill(FLOOR);
    const read = this.cqt.read(samples.subarray(MARGIN, MARGIN + length));
    input.set(read);
    const scores = await this.run(input);
    this.blocks.push(logChances(scores.subarray(0, (read.length / BINS) * CLASSES)));
  }

  finish(durationMs: number): ChordSpan[] {
    const chances = new Float32Array(this.blocks.reduce((sum, block) => sum + block.length, 0));
    let at = 0;
    for (const block of this.blocks) {
      chances.set(block, at);
      at += block.length;
    }
    const path = smoothPath(chances, CLASSES, CHANGE);
    return Array.from(path, (state, t) => ({
      startMs: Math.min(durationMs, t * FRAME_MS),
      endMs: t === path.length - 1 ? durationMs : Math.min(durationMs, (t + 1) * FRAME_MS),
      chord: CLASS_CHORDS[state],
      confidence: TWINS[state].reduce((sum, twin) => sum + Math.exp(chances[t * CLASSES + twin]), 0),
    }));
  }
}

/** Log chances of each class, never "some other chord", which would tell a player nothing. */
function logChances(scores: Float32Array) {
  const out = new Float32Array(scores.length);
  for (let start = 0; start < scores.length; start += CLASSES) {
    let top = -Infinity;
    for (let c = 0; c < CLASSES; c++) top = Math.max(top, scores[start + c]);
    let sum = 0;
    for (let c = 0; c < CLASSES; c++) sum += Math.exp(scores[start + c] - top);
    const shift = top + Math.log(sum);
    for (let c = 0; c < CLASSES; c++) out[start + c] = c === OTHER ? -1e3 : scores[start + c] - shift;
  }
  return out;
}
