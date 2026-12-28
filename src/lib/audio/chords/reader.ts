import type { ChordSpan } from "@/lib/chords/types";
import type { Beats } from "./beats";
import type { Chunk } from "./chunks";

/** Reads chords from the blocks of a song, given in order. */
export interface ChordReader {
  push(chunk: Chunk): Promise<void>;
  finish(durationMs: number, beats: Beats): ChordSpan[];
}
