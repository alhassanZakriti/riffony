import { describe, expect, it } from "vitest";
import { centsFrom, foldToString, HOLD_MS, nearestString, StringHold, TUNER_PROFILE, TUNER_TUNINGS } from "@/features/tuner/engine";
import { latencyFromTaps } from "@/lib/audio/latency";
import { YinDetector } from "@/lib/audio/pitch/yin";
import { midiToFrequency } from "@/lib/music/notes";

/** A plucked string: decaying, slightly inharmonic partials with noise. */
function pluck(f0: number, sampleRate: number, weakFundamental = false) {
  const n = TUNER_PROFILE.bufferSize;
  const out = new Float32Array(n);
  const amps = weakFundamental ? [0.25, 1, 0.6, 0.35] : [1, 0.6, 0.4, 0.2];
  let seed = 1;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    seed = (seed * 16807) % 2147483647;
    let v = (seed / 2147483647 - 0.5) * 0.02;
    amps.forEach((a, k) => {
      const h = k + 1;
      v += a * Math.exp(-t * h) * Math.sin(2 * Math.PI * f0 * h * Math.sqrt(1 + 0.00005 * h * h) * t + h);
    });
    out[i] = v * 0.2;
  }
  return out;
}

describe("tuner", () => {
  for (const sampleRate of [44100, 48000]) {
    it(`reads every string of every tuning within 3 cents at ${sampleRate} Hz`, () => {
      const yin = new YinDetector({ ...TUNER_PROFILE, sampleRate, threshold: TUNER_PROFILE.yinThreshold });
      for (const tuning of TUNER_TUNINGS)
        tuning.openMidi.forEach((midi, i) => {
          for (const off of [-30, 0, 12]) {
            const f = midiToFrequency(midi) * 2 ** (off / 1200);
            const heard = yin.detect(pluck(f, sampleRate, i < 2))!;
            expect(heard.clarity).toBeGreaterThan(TUNER_PROFILE.minClarity);
            expect(Math.abs(centsFrom(heard.frequency, midi, 440) - off), `${tuning.id} ${midi} ${off}`).toBeLessThan(3);
            expect(nearestString(heard.frequency, tuning.openMidi, 440)).toBe(i);
          }
        });
    });
  }

  it("folds an octave error back onto a known string", () => {
    expect(foldToString(164.8, 40, 440)).toBeCloseTo(82.4);
    expect(foldToString(80, 40, 440)).toBe(80);
  });

  it("follows the reference pitch", () => {
    expect(centsFrom(442, 69, 442)).toBeCloseTo(0);
    expect(centsFrom(440, 69, 442)).toBeCloseTo(-7.85, 1);
  });

  it("ticks a string off only after it has been held in tune", () => {
    const hold = new StringHold();
    expect(hold.push(2, 0).held).toBe(false);
    expect(hold.push(2, HOLD_MS - 1).held).toBe(false);
    expect(hold.push(2, HOLD_MS).held).toBe(true);
    for (let i = 0; i < 7; i++) hold.push(20, HOLD_MS + i);
    expect(hold.push(20, HOLD_MS + 10).held).toBe(false);
  });
});

describe("latency", () => {
  it("cancels a steady delay and refuses uneven or sparse taps", () => {
    expect(latencyFromTaps([40, 42, 38, 41, 40, 39, 43, 40])).toBe(-40);
    expect(latencyFromTaps([40, 40, 40])).toBeNull();
    expect(latencyFromTaps([-200, 200, -200, 200, -200, 200, -200, 200])).toBeNull();
  });
});
