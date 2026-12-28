import type { Song, SongSource, Timeline } from "@/lib/chords/types";
import { uid } from "@/lib/utils";
import { SongError } from "./audio-file";
import { type Sound, soundStart } from "./samples";

const SHORTEST_SECONDS = 5;

/** Works out the chords of a sound on this device. Rejects with a SongError the visitor can act on. */
export async function analyzeSound(
  sound: Sound,
  options: { trim: boolean; signal: AbortSignal; onProgress: (done: number) => void },
): Promise<Timeline> {
  const start = soundStart(sound);
  if (start < 0) throw new SongError("No music was heard. Turn the song up, move closer to the speaker, and try again.");
  // A recording starts at its first sound. A file keeps its own time, so the chords line up when it plays.
  const samples = options.trim && start > 0 ? sound.samples.subarray(start) : sound.samples;
  if ((sound.samples.length - start) / sound.sampleRate < SHORTEST_SECONDS)
    throw new SongError(`That was too short to work out. Use at least ${SHORTEST_SECONDS} seconds of the song.`);

  // Loaded only when someone needs it.
  const { createChordEngine } = await import("@/lib/audio/chords/engine");
  options.signal.throwIfAborted();
  const timeline = await createChordEngine().analyze(samples, sound.sampleRate, options);
  options.signal.throwIfAborted();
  if (!timeline.spans.some((s) => s.chord))
    throw new SongError("No chords could be made out. This works best with songs that have a clear guitar, piano or band.");
  return timeline;
}

export function newSong(title: string, source: SongSource, timeline: Timeline): Song {
  const now = Date.now();
  return { id: uid(), title: title.trim() || "Untitled song", artist: "", source, timeline, createdAt: now, updatedAt: now };
}
