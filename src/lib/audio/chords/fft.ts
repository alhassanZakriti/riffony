/** In-place radix-2 FFT with its tables worked out once. */
export class Fft {
  private readonly cos: Float64Array;
  private readonly sin: Float64Array;
  private readonly reversed: Uint32Array;
  readonly re: Float64Array;
  readonly im: Float64Array;

  constructor(readonly size: number) {
    const half = size / 2;
    this.cos = Float64Array.from({ length: half }, (_, i) => Math.cos((2 * Math.PI * i) / size));
    this.sin = Float64Array.from({ length: half }, (_, i) => -Math.sin((2 * Math.PI * i) / size));
    this.reversed = new Uint32Array(size);
    for (let i = 1; i < size; i++) this.reversed[i] = (this.reversed[i >> 1] >> 1) | (i & 1 ? half : 0);
    this.re = new Float64Array(size);
    this.im = new Float64Array(size);
  }

  /** Transforms `re` and `im`. */
  run() {
    const { size, cos, sin, reversed, re, im } = this;
    for (let i = 0; i < size; i++) {
      const j = reversed[i];
      if (j <= i) continue;
      const r = re[i];
      const m = im[i];
      re[i] = re[j];
      im[i] = im[j];
      re[j] = r;
      im[j] = m;
    }
    for (let span = 2; span <= size; span <<= 1) {
      const half = span >> 1;
      const step = size / span;
      for (let start = 0; start < size; start += span) {
        for (let a = start, w = 0; a < start + half; a++, w += step) {
          const b = a + half;
          const r = re[b] * cos[w] - im[b] * sin[w];
          const m = re[b] * sin[w] + im[b] * cos[w];
          re[b] = re[a] - r;
          im[b] = im[a] - m;
          re[a] += r;
          im[a] += m;
        }
      }
    }
  }
}

/** Magnitudes of windowed frames centred on given samples, two frames for each transform. */
export class Spectra {
  private readonly fft: Fft;
  private readonly window: Float64Array;

  constructor(
    private readonly size: number,
    private readonly bins: number,
  ) {
    this.fft = new Fft(size);
    this.window = Float64Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
  }

  at(samples: Float32Array, centres: number[]): Float32Array[] {
    const { size, bins, window } = this;
    const { re, im } = this.fft;
    const out: Float32Array[] = [];
    for (let c = 0; c < centres.length; c += 2) {
      const first = centres[c] - size / 2;
      const second = (centres[c + 1] ?? centres[c]) - size / 2;
      for (let i = 0; i < size; i++) {
        re[i] = (samples[first + i] ?? 0) * window[i];
        im[i] = (samples[second + i] ?? 0) * window[i];
      }
      this.fft.run();
      const a = new Float32Array(bins);
      const b = new Float32Array(bins);
      for (let k = 0; k < bins; k++) {
        const m = (size - k) & (size - 1);
        a[k] = 0.5 * Math.hypot(re[k] + re[m], im[k] - im[m]);
        b[k] = 0.5 * Math.hypot(im[k] + im[m], re[m] - re[k]);
      }
      out.push(a);
      if (c + 1 < centres.length) out.push(b);
    }
    return out;
  }
}
