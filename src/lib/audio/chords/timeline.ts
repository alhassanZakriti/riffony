import type { Timeline } from "@/lib/chords/types";
import { BeatTracker } from "./beats";
import { CHUNK, MARGIN, resample, resampledLength, type Chunk } from "./chunks";
import { HOP } from "./cqt";
import { keyOf } from "./key";
import type { ChordReader } from "./reader";
import { tidySpans } from "./spans";

/** A recording that is handed over in parts, so that it is never in memory twice. */
export interface Recording {
  length: number;
  rate: number;
  /** 0 when nothing can be heard. */
  gain: number;
  /** The recording around one block, and where that part begins. */
  part(from: number, to: number): Promise<{ samples: Float32Array; offset: number }>;
}

export async function readTimeline(
  recording: Recording,
  reader: ChordReader,
  onProgress: (done: number) => void,
): Promise<Timeline> {
  const { length, rate, gain } = recording;
  const total = resampledLength(length, rate);
  const durationMs = Math.round((length / rate) * 1000);
  const beats = new BeatTracker();
  // A last block shorter than one frame has nothing to read.
  const blocks = gain ? Math.ceil((total - HOP) / CHUNK) : 0;
  for (let index = 0; index < blocks; index++) {
    const start = index * CHUNK;
    const size = Math.min(CHUNK, total - start);
    const { samples, offset } = await recording.part(start - MARGIN, start + size + MARGIN);
    const chunk: Chunk = {
      index,
      start,
      length: size,
      samples: resample(samples, offset, rate, start - MARGIN, start + size + MARGIN, gain),
    };
    beats.push(chunk);
    await reader.push(chunk);
    onProgress((index + 1) / blocks);
  }
  if (blocks <= 0) return { version: 1, durationMs, bpm: null, beatsMs: [], key: null, spans: tidySpans([], [], durationMs) };

  const pulse = beats.finish();
  const beatsMs = pulse.times.map((time) => Math.round(time * 1000)).filter((ms) => ms <= durationMs);
  const spans = tidySpans(reader.finish(durationMs, pulse), beatsMs, durationMs);
  return {
    version: 1,
    durationMs,
    bpm: pulse.bpm && Math.round(pulse.bpm * 10) / 10,
    beatsMs,
    key: keyOf(spans),
    spans,
  };
}
