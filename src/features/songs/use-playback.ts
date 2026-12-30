"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "@/components/ui/toast";
import type { Timeline } from "@/lib/chords/types";
import { useAppStore } from "@/lib/store";
import type { EmbedPlayer } from "./embed";
import { SongPlayer, type Sound } from "./player";
import type { Groove } from "./strumming";
import { type Loop, spanAt } from "./timeline";

/** A song counts as played when nearly all of it went by. */
const PLAYED_SHARE = 0.9;
/** A tab in the background is given fewer frames, which still count. */
const MOST_BETWEEN_FRAMES_MS = 2000;

/** Plays a song and says where in it we are. `onMove` runs on every frame, so it must not set state. */
export function usePlayback({
  timeline,
  groove,
  band,
  sound,
  fileUrl,
  speed,
  loop,
  countIn,
  video,
  videoStartMs,
  onMove,
  onFinish,
}: {
  timeline: Timeline;
  groove: Groove | null;
  band: boolean;
  sound: Sound;
  fileUrl: string | null;
  speed: number;
  loop: Loop | null;
  countIn: number;
  /** The site's own player, while the song plays from its video. It keeps the time, and we follow. */
  video: EmbedPlayer | null;
  videoStartMs: number;
  onMove: (ms: number) => void;
  /** The song was played to its end without skipping most of it. */
  onFinish?: () => void;
}) {
  const volume = useAppStore((s) => s.settings.masterVolume);
  const click = useAppStore((s) => s.settings.metronomeSound);
  const [player] = useState(() => new SongPlayer());
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(() => spanAt(timeline.spans, 0));
  /** Rounded, for the clock and the slider. */
  const [shownMs, setShownMs] = useState(0);
  /** Clicks still to come before the song starts. */
  const [count, setCount] = useState(0);
  const [jumps, setJumps] = useState(0);
  const position = useRef(0);
  const countNext = useRef(false);
  /** How much of the song has gone by since it last began, so skipping to the end is not playing it. */
  const heard = useRef(0);
  const finished = useRef(onFinish);
  useEffect(() => {
    finished.current = onFinish;
  }, [onFinish]);

  const { spans, durationMs, bpm } = timeline;
  // Only the chord sound depends on the chords, so fixing one doesn't interrupt anything else.
  const quiet = useMemo<Timeline>(
    () => ({ version: 1, durationMs, bpm, beatsMs: [], key: null, spans: [] }),
    [bpm, durationMs],
  );
  const played = sound === "chords" ? timeline : quiet;

  const place = useCallback(
    (ms: number) => {
      position.current = ms;
      setIndex(spanAt(spans, ms));
      setShownMs(Math.floor(ms / 250) * 250);
      onMove(ms);
    },
    [onMove, spans],
  );
  const latestPlace = useRef(place);
  useEffect(() => {
    latestPlace.current = place;
  }, [place]);

  useEffect(() => {
    if (!playing || sound === "video") return;
    const clicks = countNext.current && sound === "silent" ? countIn : 0;
    countNext.current = false;
    const from = position.current;
    let frame = 0;
    let over = false;
    let last = from;
    if (from === 0) heard.current = 0;

    const step = () => {
      const ms = player.position();
      if (ms > last) heard.current += Math.min(ms - last, MOST_BETWEEN_FRAMES_MS);
      last = Math.max(last, ms);
      if (player.interrupted) return setPlaying(false);
      if (!loop && ms >= durationMs) {
        setPlaying(false);
        latestPlace.current(0);
        if (heard.current >= durationMs * PLAYED_SHARE) finished.current?.();
        return;
      }
      const early = clicks ? from - ms : 0;
      setCount(early > 0 ? Math.ceil(early / ((bpm ? 60_000 / bpm : 600))) : 0);
      latestPlace.current(early > 0 ? from : ms);
      frame = requestAnimationFrame(step);
    };

    player.play({ timeline: played, groove, band, sound, fileUrl, fromMs: from, speed, loop, volume, countIn: clicks, click }).then(
      () => {
        if (!over) frame = requestAnimationFrame(step);
      },
      () => {
        if (over) return;
        setPlaying(false);
        toast("The sound could not be played. Please try again.");
      },
    );
    return () => {
      over = true;
      cancelAnimationFrame(frame);
      player.stop();
      setCount(0);
    };
  }, [band, bpm, click, countIn, durationMs, fileUrl, groove, jumps, loop, played, player, playing, sound, speed, volume]);

  // The video can be started, stopped and moved from its own controls, so it is followed even while paused.
  useEffect(() => {
    if (sound !== "video" || !video) return;
    let last = NaN;
    const follow = () => {
      const ms = video.time() * 1000 - videoStartMs;
      if (loop && ms >= loop.endMs) video.seek((loop.startMs + videoStartMs) / 1000);
      else if (ms !== last) latestPlace.current((last = ms));
      frame = requestAnimationFrame(follow);
    };
    let frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [loop, sound, video, videoStartMs]);

  useEffect(() => video?.setSpeed?.(speed), [speed, video]);

  // Leaving the page hides it rather than unmounting it, and it should not start by itself on the way back.
  useEffect(() => () => setPlaying(false), []);

  const jump = useCallback(
    (ms: number) => {
      place(ms);
      if (sound === "video") video?.seek(Math.max(0, ms + videoStartMs) / 1000);
      else setJumps((n) => n + 1);
    },
    [place, sound, video, videoStartMs],
  );

  return {
    playing,
    index,
    shownMs,
    count,
    /** For a video, which says for itself when it plays. */
    setPlaying,
    toggle: () => {
      if (sound === "video") return playing ? video?.pause() : video?.play();
      countNext.current = !playing;
      setPlaying(!playing);
    },
    jump,
    nudge: (ms: number) => player.nudge(ms),
  };
}
