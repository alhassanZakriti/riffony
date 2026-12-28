"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { analyzeSound } from "@/features/songs/analyze";
import { readAudioFile, SongError } from "@/features/songs/audio-file";
import { rememberFile } from "@/features/songs/open-files";
import { useWakeLock } from "@/features/songs/use-wake-lock";
import { LOW_CONFIDENCE, type Timeline } from "@/lib/chords/types";
import { uid } from "@/lib/utils";
import { libraryApi, messageOf } from "./api";
import { nameOfFile } from "./names";

export interface ImportItem {
  key: string;
  file: File;
  title: string;
  artist: string;
  state: "waiting" | "working" | "saving" | "saved" | "failed";
  /** 0 to 1 while working. */
  progress: number;
  error: string | null;
  /** Kept when the chords are ready but saving failed, so they needn't be worked out again. */
  timeline: Timeline | null;
  guesses: number;
  songId: string | null;
}

/** Share of a song's chords the app was unsure of. */
export function guessShare({ spans }: Timeline): number {
  let total = 0;
  let unsure = 0;
  for (const { chord, startMs, endMs, confidence } of spans) {
    if (!chord) continue;
    total += endMs - startMs;
    if (confidence < LOW_CONFIDENCE) unsure += endMs - startMs;
  }
  return total ? unsure / total : 0;
}

/**
 * Works through song files one after another, on this computer. Only the chords and names are sent, and
 * each song is saved as a draft as soon as it is ready.
 */
export function useImporter(onSaved: () => void) {
  const [items, setItems] = useState<ImportItem[]>([]);
  const queue = useRef<ImportItem[]>([]);
  const abort = useRef<AbortController | null>(null);
  const saved = useRef(onSaved);
  useEffect(() => {
    saved.current = onSaved;
  }, [onSaved]);

  const update = useCallback((key: string, patch: Partial<ImportItem>) => {
    queue.current = queue.current.map((i) => (i.key === key ? { ...i, ...patch } : i));
    setItems(queue.current);
  }, []);

  const run = useCallback(async () => {
    if (abort.current) return;
    const controller = new AbortController();
    abort.current = controller;
    const { signal } = controller;
    for (;;) {
      const item = queue.current.find((i) => i.state === "waiting");
      if (!item || signal.aborted) break;
      const { key, file } = item;
      try {
        let { timeline } = item;
        if (!timeline) {
          update(key, { state: "working", progress: 0, error: null });
          const names = await nameOfFile(file);
          update(key, names);
          const sound = await readAudioFile(file);
          signal.throwIfAborted();
          timeline = await analyzeSound(sound, {
            trim: false,
            signal,
            onProgress: (progress) => !signal.aborted && update(key, { progress }),
          });
          update(key, { timeline, guesses: guessShare(timeline) });
        }
        const { title, artist } = queue.current.find((i) => i.key === key)!;
        update(key, { state: "saving", error: null });
        const songId = await libraryApi.add({ title: title || file.name, artist, timeline });
        rememberFile(songId, file);
        update(key, { state: "saved", songId, timeline: null });
        saved.current();
      } catch (error) {
        // Stopped on the way out: it waits for the page to come back.
        if (signal.aborted) update(key, { state: "waiting", progress: 0 });
        else update(key, { state: "failed", error: error instanceof SongError ? error.message : messageOf(error) });
      }
    }
    if (abort.current === controller) abort.current = null;
  }, [update]);

  const add = useCallback(
    (files: File[]) => {
      queue.current = [
        ...queue.current,
        ...files.map(
          (file): ImportItem => ({
            key: uid(),
            file,
            title: file.name,
            artist: "",
            state: "waiting",
            progress: 0,
            error: null,
            timeline: null,
            guesses: 0,
            songId: null,
          }),
        ),
      ];
      setItems(queue.current);
      void run();
    },
    [run],
  );

  const retry = useCallback(
    (key: string) => {
      update(key, { state: "waiting", error: null });
      void run();
    },
    [run, update],
  );

  const clearDone = useCallback(() => {
    queue.current = queue.current.filter((i) => i.state !== "saved");
    setItems(queue.current);
  }, []);

  useEffect(() => {
    void run();
    return () => {
      abort.current?.abort();
      abort.current = null;
    };
  }, [run]);

  useWakeLock(items.some((i) => i.state === "working" || i.state === "waiting"));

  return { items, add, retry, clearDone };
}
