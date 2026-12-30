import { playBass, playKit, playStrum, tuneStrings } from "@/lib/audio/band";
import { contextToPerformanceOffset, getAudioContext, resumeAudio } from "@/lib/audio/context";
import { LookaheadScheduler, type ScheduledEvent } from "@/lib/audio/scheduler";
import { playClick, playTone } from "@/lib/audio/sounds";
import { pianoNotes } from "@/lib/chords/shapes";
import type { Chord, Timeline } from "@/lib/chords/types";
import type { MetronomeSound } from "@/types";
import { bandHits, type BandHit, type Groove, guitarNotes } from "./strumming";
import { foldLoop, type Loop, spanAt } from "./timeline";

/** The visitor's own file, the app's plain chord sound, or nothing while the song plays somewhere else. */
type OwnSound = "file" | "chords" | "silent";
/** Also the song's video in its site's player, which plays itself. */
export type Sound = OwnSound | "video";

export interface PlayOptions {
  timeline: Timeline;
  /** How the chords are strummed. Without it they sound plainly, on the beat. */
  groove: Groove | null;
  /** Drums and bass as well. */
  band: boolean;
  sound: OwnSound;
  fileUrl: string | null;
  fromMs: number;
  /** 0.5 to 1. */
  speed: number;
  loop: Loop | null;
  volume: number;
  /** Clicks before a silent start. */
  countIn: number;
  click: MetronomeSound;
}

const LEAD_SECONDS = 0.1;
/** Looped chords are written out ahead for this long, which outlasts any practice of one part. */
const LOOP_MS = 30 * 60_000;

export interface Strum {
  /** Song time. */
  ms: number;
  chord: Chord;
  holdMs: number;
  /** On a chord change rather than on a beat within one. */
  change: boolean;
}

/** When to sound which chord between two points: on every change, and more softly on the beats in between. */
export function strums(timeline: Timeline, fromMs: number, toMs: number): Strum[] {
  const { spans, beatsMs } = timeline;
  const beatMs = timeline.bpm ? 60_000 / timeline.bpm : 600;
  const starts = spans.map((s) => s.startMs);
  // A beat this close to a change is the change.
  const between = beatsMs.filter((b) => {
    const i = spanAt(spans, b);
    return b - (starts[i] ?? -Infinity) > beatMs * 0.4 && (starts[i + 1] ?? Infinity) - b > beatMs * 0.4;
  });
  const hits = [...starts.map((ms) => ({ ms, change: true })), ...between.map((ms) => ({ ms, change: false }))];
  // Starting halfway through a chord sounds it straight away.
  if (!hits.some((h) => Math.abs(h.ms - fromMs) < 1)) hits.push({ ms: fromMs, change: true });
  const played = hits.filter((h) => h.ms >= fromMs && h.ms < toMs).sort((a, b) => a.ms - b.ms);
  return played.flatMap(({ ms, change }, i) => {
    const span = spans[spanAt(spans, ms)];
    if (!span?.chord || ms >= span.endMs) return [];
    const until = Math.min(played[i + 1]?.ms ?? toMs, span.endMs);
    return [{ ms, change, chord: span.chord, holdMs: until - ms }];
  });
}

function playChord(chord: Chord, time: number, seconds: number, volume: number) {
  const notes = pianoNotes(chord).map((midi, i) => playTone(midi, time + i * 0.012, Math.max(0.3, seconds * 1.15), volume));
  return { stop: (when?: number) => notes.forEach((n) => n.stop(when)) };
}

function playHit(hit: BandHit, time: number, speed: number, volume: number) {
  if (hit.part === "drum") return playKit(hit.voice, time, volume * hit.level * 0.55);
  const seconds = hit.holdMs / 1000 / speed;
  if (hit.part === "bass") return playBass(hit.midi, time, seconds, volume * 0.5);
  return playStrum(hit.mark, guitarNotes(hit.chord), time, seconds, volume * 0.8);
}

/** Plays a song in one of three ways and always knows where in it we are. */
export class SongPlayer {
  private readonly scheduler = new LookaheadScheduler();
  private scheduled = false;
  private audio: HTMLAudioElement | null = null;
  /** Counts starts and stops, so a slow start that was overtaken gives up. */
  private turn = 0;
  private run: { options: PlayOptions; startedAt: number; now: () => number } | null = null;

  /** True when something other than this page paused the file, such as a phone call or a media key. */
  get interrupted() {
    return this.run?.options.sound === "file" && !!this.audio?.paused && !this.audio.ended;
  }

  async play(options: PlayOptions): Promise<void> {
    this.stop();
    const turn = this.turn;
    const { loop, sound } = options;
    if (loop && (options.fromMs < loop.startMs || options.fromMs >= loop.endMs)) options = { ...options, fromMs: loop.startMs };

    if (sound === "file" && options.fileUrl) {
      const audio = this.audio?.src === options.fileUrl ? this.audio : new Audio(options.fileUrl);
      this.audio = audio;
      audio.preservesPitch = true;
      audio.playbackRate = options.speed;
      audio.volume = options.volume;
      audio.currentTime = options.fromMs / 1000;
      await audio.play();
      if (turn !== this.turn) return audio.pause();
      this.run = { options, startedAt: 0, now: () => 0 };
      return;
    }

    const context = await resumeAudio();
    if (turn !== this.turn) return;
    // Before the clock is read, as it takes a slow phone a moment.
    if (sound === "chords" && options.groove)
      tuneStrings(new Set(options.timeline.spans.flatMap((s) => (s.chord ? guitarNotes(s.chord) : []))));
    const beatSeconds = (options.timeline.bpm ? 60 / options.timeline.bpm : 0.6) / options.speed;
    const first = context.currentTime + LEAD_SECONDS;
    const start = first + (sound === "silent" ? options.countIn * beatSeconds : 0);

    const events: ScheduledEvent[] = [];
    if (sound === "silent") {
      for (let i = 0; i < options.countIn; i++)
        events.push({
          time: first + i * beatSeconds,
          play: (time) => playClick(time, { accent: i === 0, sound: options.click, volume: options.volume }),
        });
    } else {
      this.addChords(events, options, start);
    }
    this.scheduler.start(events);
    this.scheduled = true;

    const offset = contextToPerformanceOffset(context);
    this.run = {
      options,
      startedAt: start * 1000 + offset,
      // Phones may stop this page's sound when another app starts playing, so a silent run keeps time without it.
      now: sound === "silent" ? () => performance.now() : () => getAudioContext().currentTime * 1000 + offset,
    };
  }

  private addChords(events: ScheduledEvent[], options: PlayOptions, start: number) {
    const { timeline, fromMs, loop, speed, volume, groove, band } = options;
    const add = (from: number, to: number, elapsedMs: number) => {
      if (groove) {
        for (const hit of bandHits(timeline, groove, from, to, band))
          events.push({
            time: start + (elapsedMs + Math.max(0, hit.ms - from)) / 1000 / speed,
            play: (time) => playHit(hit, time, speed, volume),
          });
        return;
      }
      for (const s of strums(timeline, from, to))
        events.push({
          time: start + (elapsedMs + s.ms - from) / 1000 / speed,
          play: (time) => playChord(s.chord, time, s.holdMs / 1000 / speed, volume * (s.change ? 0.3 : 0.16)),
        });
    };
    const end = loop?.endMs ?? timeline.durationMs;
    add(fromMs, end, 0);
    if (!loop) return;
    const length = loop.endMs - loop.startMs;
    for (let elapsed = end - fromMs; elapsed < LOOP_MS; elapsed += length) add(loop.startMs, loop.endMs, elapsed);
  }

  /** Song time in milliseconds. During a count-in this is before the place we start from. */
  position(): number {
    if (!this.run) return 0;
    const { options, startedAt, now } = this.run;
    const { loop, speed, fromMs } = options;
    if (options.sound === "file" && this.audio) {
      const ms = this.audio.currentTime * 1000;
      if (this.audio.ended) {
        // Some files end a little before the length they were read at.
        if (!loop) return options.timeline.durationMs;
        this.audio.currentTime = loop.startMs / 1000;
        void this.audio.play().catch(() => {});
        return loop.startMs;
      }
      if (!loop || ms < loop.endMs) return ms;
      this.audio.currentTime = loop.startMs / 1000;
      return loop.startMs;
    }
    return foldLoop(fromMs + (now() - startedAt) * speed, loop);
  }

  /** Moves a silent run against the song playing elsewhere. Positive shows chords sooner. */
  nudge(ms: number) {
    if (this.run) this.run.startedAt -= ms / this.run.options.speed;
  }

  stop() {
    this.turn++;
    this.run = null;
    this.audio?.pause();
    // Stopping the scheduler opens an audio context, which must wait for a tap.
    if (this.scheduled) this.scheduler.stop();
    this.scheduled = false;
  }
}
