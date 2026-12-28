import { CHUNK, RATE } from "./chunks";
import { Fft } from "./fft";

/** 24 bins an octave over six octaves from C1, a frame every 2,048 samples: what the model was trained on. */
export const BINS = 144;
export const HOP = 2048;
/** Log magnitude of an empty bin. */
export const FLOOR = Math.log(1e-6);
const SIZE = 32768;
const C1 = 32.70319566257483;

interface Kernel {
  bins: Int32Array;
  re: Float64Array;
  im: Float64Array;
}

/** Constant-Q spectrogram with the same numbers as librosa, which the model needs. */
export class LogCqt {
  private readonly fft = new Fft(SIZE);
  private readonly kernels = Array.from({ length: BINS }, (_, bin) => this.kernel(C1 * 2 ** (bin / 24)));

  /** One wavelet in the frequency domain, without its negligible bins. */
  private kernel(frequency: number): Kernel {
    const { re, im } = this.fft;
    re.fill(0);
    im.fill(0);
    const ratio = 2 ** (1 / 12);
    const length = (((ratio + 1) / (ratio - 1)) * RATE) / frequency;
    const first = Math.floor(-length / 2);
    const count = Math.floor(length / 2) - first;
    let sum = 0;
    for (let i = 0; i < count; i++) {
      const weight = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / count);
      const phase = (2 * Math.PI * frequency * (first + i)) / RATE;
      const at = (first + i + SIZE) % SIZE;
      re[at] = weight * Math.cos(phase);
      im[at] = weight * Math.sin(phase);
      sum += weight;
    }
    this.fft.run();
    const magnitude = (k: number) => Math.hypot(re[k], im[k]);
    let peak = 0;
    for (let k = 0; k < SIZE / 2; k++) peak = Math.max(peak, magnitude(k));
    const kept: number[] = [];
    for (let k = 0; k < SIZE / 2; k++) if (magnitude(k) > 1e-3 * peak) kept.push(k);
    const scale = Math.sqrt(length) / sum / SIZE;
    return {
      bins: Int32Array.from(kept),
      re: Float64Array.from(kept, (k) => re[k] * scale),
      im: Float64Array.from(kept, (k) => im[k] * scale),
    };
  }

  /** Frames of `BINS` values each. A block is read as if silence were around it, as in training. */
  read(block: Float32Array): Float32Array {
    const frames = Math.floor(Math.min(block.length, CHUNK) / HOP) + 1;
    const out = new Float32Array(frames * BINS);
    const { re, im } = this.fft;
    for (let t = 0; t < frames; t += 2) {
      // Two frames in one transform: one in the real part, one in the imaginary part.
      re.fill(0);
      im.fill(0);
      const start = t * HOP - SIZE / 2;
      for (let i = 0; i < SIZE; i++) {
        const at = (i + SIZE / 2) & (SIZE - 1);
        re[at] = block[start + i] ?? 0;
        im[at] = block[start + HOP + i] ?? 0;
      }
      this.fft.run();
      for (let bin = 0; bin < BINS; bin++) {
        const kernel = this.kernels[bin];
        let aRe = 0;
        let aIm = 0;
        let bRe = 0;
        let bIm = 0;
        for (let i = 0; i < kernel.bins.length; i++) {
          const k = kernel.bins[i];
          const m = (SIZE - k) & (SIZE - 1);
          const xRe = (re[k] + re[m]) / 2;
          const xIm = (im[k] - im[m]) / 2;
          const yRe = (im[k] + im[m]) / 2;
          const yIm = (re[m] - re[k]) / 2;
          const u = kernel.re[i];
          const v = -kernel.im[i];
          aRe += xRe * u - xIm * v;
          aIm += xRe * v + xIm * u;
          bRe += yRe * u - yIm * v;
          bIm += yRe * v + yIm * u;
        }
        out[t * BINS + bin] = Math.log(Math.hypot(aRe, aIm) + 1e-6);
        if (t + 1 < frames) out[(t + 1) * BINS + bin] = Math.log(Math.hypot(bRe, bIm) + 1e-6);
      }
    }
    return out;
  }
}
