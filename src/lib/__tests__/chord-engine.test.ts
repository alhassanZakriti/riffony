import { afterEach, describe, expect, it, vi } from "vitest";
import { QUALITIES, type Chord, type ChordSpan, type Quality } from "@/lib/chords/types";
import { findBeats } from "@/lib/audio/chords/beats";
import { gainFor, RATE, resample, sourceRange } from "@/lib/audio/chords/chunks";
import { createChordEngine } from "@/lib/audio/chords/engine";
import { keyOf } from "@/lib/audio/chords/key";
import { FRAMES, ModelReader } from "@/lib/audio/chords/model-reader";
import { dropSlips, snapToBeats, tidySpans } from "@/lib/audio/chords/spans";
import { TemplateReader } from "@/lib/audio/chords/template-reader";
import { readTimeline, type Recording } from "@/lib/audio/chords/timeline";
import { CLASS_CHORDS, CLASSES, NO_CHORD, OTHER } from "@/lib/audio/chords/vocabulary";

const C: Chord = { root: 0, quality: "maj" };
const G: Chord = { root: 7, quality: "maj" };
const span = (startMs: number, endMs: number, chord: Chord | null, confidence = 0.9): ChordSpan => ({
  startMs,
  endMs,
  chord,
  confidence,
});

const song = (progression: [number, Quality][], ms = 2000) =>
  progression.map(([root, quality], i) => span(i * ms, (i + 1) * ms, { root, quality }));

const sine = (frequency: number, rate: number, seconds: number) =>
  Float32Array.from({ length: Math.round(rate * seconds) }, (_, i) => Math.sin((2 * Math.PI * frequency * i) / rate));

const recordingOf = (samples: Float32Array, rate = RATE): Recording => ({
  length: samples.length,
  rate,
  gain: gainFor(samples),
  part: async (from, to) => {
    const [start, end] = sourceRange(from, to, rate, samples.length);
    return { samples: samples.slice(start, end), offset: start };
  },
});

/** A stand-in for the model that hears one class everywhere. */
const hears = (heard: number) => async () =>
  Float32Array.from({ length: FRAMES * CLASSES }, (_, i) => (i % CLASSES === heard ? 12 : 0));

describe("resample", () => {
  const worst = (rate: number, frequency: number) => {
    const out = resample(sine(frequency, rate, 0.5), 0, rate, 0, RATE / 2);
    const wanted = sine(frequency, RATE, 0.5);
    let error = 0;
    for (let i = 200; i < out.length - 200; i++) error = Math.max(error, Math.abs(out[i] - wanted[i]));
    return error;
  };

  it.each([16000, 44100, 48000, 96000])("keeps a tone from %i Hz as it was", (rate) => {
    expect(worst(rate, 440)).toBeLessThan(0.01);
    expect(worst(rate, 5000)).toBeLessThan(0.02);
  });

  it("removes what the lower rate can't hold instead of folding it back", () => {
    const out = resample(sine(15000, 48000, 0.5), 0, 48000, 0, RATE / 2);
    expect(Math.max(...out.subarray(200, -200))).toBeLessThan(0.01);
  });

  it("gives the same samples from a part as from the whole", () => {
    const whole = sine(300, 44100, 1);
    const [start, end] = sourceRange(5000, 6000, 44100, whole.length);
    const part = resample(whole.slice(start, end), start, 44100, 5000, 6000);
    const all = resample(whole, 0, 44100, 0, 10000).subarray(5000, 6000);
    part.forEach((v, i) => expect(v).toBeCloseTo(all[i], 5));
  });
});

describe("gainFor", () => {
  it("brings quiet and loud recordings to one level, and leaves silence alone", () => {
    const loud = sine(200, RATE, 1);
    const quiet = loud.map((v) => v / 100);
    expect(gainFor(quiet) / 100).toBeCloseTo(gainFor(loud), 3);
    expect(gainFor(new Float32Array(1000))).toBe(0);
    expect(gainFor(new Float32Array(0))).toBe(0);
  });
});

describe("the model's vocabulary", () => {
  it("names every class with a quality the app has", () => {
    expect(CLASS_CHORDS).toHaveLength(CLASSES);
    for (const chord of CLASS_CHORDS) if (chord) expect(QUALITIES).toContain(chord.quality);
    expect(CLASS_CHORDS[NO_CHORD]).toBeNull();
    expect(CLASS_CHORDS[OTHER]).toBeNull();
  });

  it("finds the right root and quality", () => {
    expect(CLASS_CHORDS[1]).toEqual({ root: 0, quality: "maj" });
    expect(CLASS_CHORDS[9 * 14 + 6]).toEqual({ root: 9, quality: "m7" });
    expect(CLASS_CHORDS[11 * 14 + 11]).toEqual({ root: 11, quality: "m7b5" });
    expect(CLASS_CHORDS[2 * 14 + 7]).toEqual({ root: 2, quality: "min" });
  });
});

describe("keyOf", () => {
  it.each<[string, [number, Quality][], number, string]>([
    ["G D Em C", [[7, "maj"], [2, "maj"], [4, "min"], [0, "maj"]], 7, "major"],
    ["Am F C G", [[9, "min"], [5, "maj"], [0, "maj"], [7, "maj"]], 9, "minor"],
    ["Dm Gm A7 Dm", [[2, "min"], [7, "min"], [9, "7"], [2, "min"]], 2, "minor"],
    ["Cm7 F7 Bbmaj7", [[0, "m7"], [5, "7"], [10, "maj7"]], 10, "major"],
    ["E7 A7 B7 E7", [[4, "7"], [9, "7"], [11, "7"], [4, "7"]], 4, "major"],
  ])("reads %s", (_, chords, root, mode) => {
    expect(keyOf(song(chords))).toEqual({ root, mode });
  });

  it("says nothing about too little music", () => {
    expect(keyOf([span(0, 60000, null)])).toBeNull();
    expect(keyOf([span(0, 1000, C)])).toBeNull();
  });
});

describe("tidying spans", () => {
  it("joins the same chord and weighs the confidence by length", () => {
    const [joined, ...rest] = dropSlips([span(0, 1000, C, 0.9), span(1000, 4000, C, 0.5)]);
    expect(rest).toEqual([]);
    expect(joined).toMatchObject({ startMs: 0, endMs: 4000, chord: C });
    expect(joined.confidence).toBeCloseTo(0.6);
  });

  it("gives a slip's time to its neighbours", () => {
    expect(dropSlips([span(0, 1000, C), span(1000, 1100, G), span(1100, 2000, C)])).toHaveLength(1);
    const out = dropSlips([span(0, 1000, C), span(1000, 1100, null), span(1100, 2000, G)]);
    expect(out.map((s) => [s.startMs, s.endMs])).toEqual([[0, 1050], [1050, 2000]]);
  });

  it("moves a change to a close beat only", () => {
    const beats = [0, 500, 1000, 1500, 2000];
    expect(snapToBeats([span(0, 930, C), span(930, 2000, G)], beats)[1].startMs).toBe(1000);
    expect(snapToBeats([span(0, 760, C), span(760, 2000, G)], beats)[1].startMs).toBe(760);
  });

  it("covers the whole song without gaps", () => {
    const out = tidySpans([span(0, 700.4, C), span(700.4, 740, G), span(740, 3000.7, G)], [], 3100);
    expect(out[0].startMs).toBe(0);
    expect(out.at(-1)?.endMs).toBe(3100);
    out.slice(1).forEach((s, i) => expect(s.startMs).toBe(out[i].endMs));
  });
});

describe("findBeats", () => {
  it("finds a steady pulse", () => {
    const rises = Array.from({ length: 3000 }, (_, t) => (t % 50 === 10 ? 1 : 0));
    const { bpm, times } = findBeats(rises, 100);
    expect(bpm).toBeCloseTo(120, 0);
    expect(times.length).toBeGreaterThan(50);
  });

  it("doesn't hear a pulse in noise", () => {
    let seed = 1;
    const noise = Array.from({ length: 6000 }, () => (seed = (seed * 16807) % 2147483647) / 2147483647);
    expect(findBeats(noise, 86).bpm).toBeNull();
  });

  it("gives none for a short clip or no onsets", () => {
    expect(findBeats([0, 1, 0], 100)).toEqual({ bpm: null, times: [] });
    expect(findBeats(new Array(3000).fill(0), 100)).toEqual({ bpm: null, times: [] });
  });
});

describe("readTimeline", () => {
  const silent = { bpm: null, beatsMs: [], key: null };

  it("gives one empty span for silence and for a clip too short to read", async () => {
    const quiet = await readTimeline(recordingOf(new Float32Array(RATE)), new ModelReader(hears(1)), () => {});
    expect(quiet).toMatchObject({ ...silent, spans: [{ startMs: 0, endMs: 1000, chord: null }] });
    const short = await readTimeline(recordingOf(sine(440, RATE, 0.05)), new ModelReader(hears(1)), () => {});
    expect(short).toMatchObject({ ...silent, spans: [{ startMs: 0, endMs: 50, chord: null }] });
    const nothing = await readTimeline(recordingOf(new Float32Array(0)), new ModelReader(hears(1)), () => {});
    expect(nothing).toMatchObject({ ...silent, durationMs: 0, spans: [] });
  });

  it("carries the model's chord and certainty over a block's edge", async () => {
    const done: number[] = [];
    const samples = sine(262, RATE, 10.5);
    const { spans } = await readTimeline(recordingOf(samples), new ModelReader(hears(1)), (d) => done.push(d));
    expect(spans).toHaveLength(1);
    expect(spans[0]).toMatchObject({ startMs: 0, endMs: 10500, chord: C });
    expect(spans[0].confidence).toBeGreaterThan(0.99);
    expect(done).toEqual([0.5, 1]);
  });

  it("hears a plain triad without the model", async () => {
    const tones = [130.81, 261.63, 329.63, 392].map((f) => sine(f, RATE, 3));
    const samples = tones[0].map((_, i) => tones.reduce((sum, tone) => sum + tone[i] / 8, 0));
    const { spans } = await readTimeline(recordingOf(samples), new TemplateReader(), () => {});
    expect(spans.map((s) => s.chord)).toEqual([C]);
  });
});

describe("createChordEngine", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("stops its worker and rejects when aborted", async () => {
    const terminate = vi.fn();
    vi.stubGlobal("location", { origin: "http://localhost" });
    vi.stubGlobal("Worker", function () {
      return { terminate, postMessage: () => {} };
    });
    const abort = new AbortController();
    const analysis = createChordEngine().analyze(sine(200, RATE, 1), RATE, { signal: abort.signal });
    abort.abort();
    await expect(analysis).rejects.toMatchObject({ name: "AbortError" });
    expect(terminate).toHaveBeenCalledOnce();
    await expect(createChordEngine().analyze(sine(200, RATE, 1), RATE, { signal: abort.signal })).rejects.toMatchObject({
      name: "AbortError",
    });
  });
});
