"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useKeyPress } from "@/hooks/keyboard/use-key-press";
import { contextToPerformanceOffset, resumeAudio } from "@/lib/audio/context";
import { latencyFromTaps } from "@/lib/audio/latency";
import { LookaheadScheduler } from "@/lib/audio/scheduler";
import { playClick } from "@/lib/audio/sounds";
import { analyzeTempo, type TimedEvent } from "@/lib/scoring/tempo";
import { useAppStore } from "@/lib/store";

const INTERVAL_MS = 600;
const LISTEN_BEATS = 4;
const TAP_BEATS = 16;

/** Tap along to a click you can hear; the usual gap is this device's delay. */
export function LatencyCalibration() {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const [running, setRunning] = useState(false);
  const [taps, setTaps] = useState(0);
  const [result, setResult] = useState<string | null>(null);
  const scheduler = useRef(new LookaheadScheduler());
  const tapsRef = useRef<TimedEvent[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = useCallback(() => {
    scheduler.current.stop();
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setRunning(false);
  }, []);
  useEffect(() => {
    const s = scheduler.current;
    return () => {
      s.stop();
      if (timer.current) clearTimeout(timer.current);
      setRunning(false);
    };
  }, []);

  const start = async () => {
    const ctx = await resumeAudio();
    const first = ctx.currentTime + 0.3;
    const offset = contextToPerformanceOffset(ctx);
    const beats = Array.from({ length: LISTEN_BEATS + TAP_BEATS }, (_, i) => first + (i * INTERVAL_MS) / 1000);
    tapsRef.current = [];
    setTaps(0);
    setResult(null);
    setRunning(true);
    scheduler.current.start(
      beats.map((time, i) => ({
        time,
        play: (t: number) =>
          playClick(t, { accent: i % 4 === 0, sound: settings.metronomeSound, volume: settings.metronomeVolume }),
      })),
    );
    const expected = beats.slice(LISTEN_BEATS).map((t) => ({ time: t * 1000 + offset, segment: 0 }));
    timer.current = setTimeout(
      () => {
        stop();
        const { hits } = analyzeTempo(expected, tapsRef.current, INTERVAL_MS);
        const latency = latencyFromTaps(hits.map((h) => h.deviation));
        if (latency === null) {
          setResult("Your taps were too few or too uneven to measure. Try again, one tap on every click.");
          return;
        }
        updateSettings({ latencyOffsetMs: latency });
        setResult(`Set to ${latency} ms.`);
      },
      300 + (LISTEN_BEATS + TAP_BEATS) * INTERVAL_MS,
    );
  };

  const tap = (time: number) => {
    tapsRef.current.push({ time, segment: 0 });
    setTaps((n) => n + 1);
  };

  useKeyPress((code, e) => {
    if (code !== "Space") return;
    e.preventDefault();
    tap(e.timeStamp || performance.now());
  }, running);

  return (
    <div className="py-4">
      {running ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="lg"
            className="min-w-48 touch-manipulation"
            onPointerDown={(e) => {
              e.preventDefault();
              tap(performance.now());
            }}
          >
            Tap on every click
          </Button>
          <Button size="lg" variant="ghost" onClick={stop}>
            Cancel
          </Button>
          <span className="text-sm text-muted tabular">{taps} taps. The space bar works too.</span>
        </div>
      ) : (
        <Button onClick={() => void start()}>Measure it by tapping along</Button>
      )}
      <p className="mt-2 text-sm text-muted" role="status">
        {result}
      </p>
    </div>
  );
}
