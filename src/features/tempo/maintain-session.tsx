"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { SessionResults } from "@/components/training/session-results";
import { SessionStage, SetupField } from "@/components/training/session-stage";
import { TimingLane } from "@/components/training/timing-lane";
import { TierSelector } from "@/components/training/tier-selector";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Caps } from "@/components/training/caps";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { contextToPerformanceOffset, resumeAudio } from "@/lib/audio/context";
import { LookaheadScheduler } from "@/lib/audio/scheduler";
import { playClick, playFeedback } from "@/lib/audio/sounds";
import { subscribeMidiNoteOn } from "@/lib/audio/midi";
import { SESSION_LENGTHS } from "@/lib/store/defaults";
import { useAppStore, type RecordOutcome } from "@/lib/store";
import {
  analyzeTempo,
  isPerfectTempo,
  scoreTempo,
  type TimedEvent,
  type TempoAnalysis,
  type HitGrade,
} from "@/lib/scoring/tempo";
import { useFocusMode } from "@/hooks/training/use-focus-mode";
import { useKeyPress } from "@/hooks/keyboard/use-key-press";
import { bestScoreForTier, highestUnlockedTier, TIER_NAMES, tierProgress } from "@/features/gamification/tiers";
import { cn, formatClock } from "@/lib/utils";
import type { Tier } from "@/types";
import { mayPractice } from "@/features/billing/plan-store";
import {
  SUBDIVISION_LABEL,
  TEMPO_TIERS,
  intervalMs,
  type Subdivision,
} from "./config";
import { TimingDeviationChart, timingCue } from "./timing-chart";

type Phase = "setup" | "running" | "paused" | "results";
type RunPhase = "guided" | "independent";

const GRADE_TONE: Record<HitGrade, string> = {
  perfect: "text-success",
  great: "text-accent",
  good: "text-warning",
  off: "text-error",
};

const GRADE_LABEL: Record<HitGrade, string> = { perfect: "Perfect", great: "Great", good: "Good", off: "Off the beat" };

export function MaintainTempoSession({ header }: { header?: ReactNode }) {
  const settings = useAppStore((s) => s.settings);
  const sessions = useAppStore((s) => s.sessions);
  const recordSession = useAppStore((s) => s.recordSession);
  const setLastTier = useAppStore((s) => s.setLastTier);
  const lastTier = useAppStore((s) => s.lastTier["tempo-maintain"] ?? 0);
  const unlocked = highestUnlockedTier(sessions, "tempo");
  const progressInfo = tierProgress(sessions, "tempo");
  const bestByTier = bestScoreForTier(sessions, "tempo-maintain");

  const [tier, setTier] = useState<Tier>(Math.min(lastTier, unlocked) as Tier);
  const [bpm, setBpm] = useState(TEMPO_TIERS[tier].bpms.includes(100) ? 100 : TEMPO_TIERS[tier].bpms[0]);
  const [subdivision, setSubdivision] = useState<Subdivision>("quarter");
  const [phase, setPhase] = useState<Phase>("setup");
  const [runPhase, setRunPhase] = useState<RunPhase>("guided");
  const [flash, setFlash] = useState(0);
  const [live, setLive] = useState({
    hit: 0,
    missed: 0,
    accuracy: 0,
    lastGrade: null as HitGrade | null,
    lastDeviation: null as number | null,
    offsets: [] as number[],
  });
  const [elapsed, setElapsed] = useState(0);
  const [progress, setProgress] = useState(0);
  const [outcome, setOutcome] = useState<RecordOutcome | null>(null);
  const [lastAnalysis, setLastAnalysis] = useState<TempoAnalysis | null>(null);

  const scheduler = useRef(new LookaheadScheduler());
  const expectedRef = useRef<TimedEvent[]>([]);
  const tapsRef = useRef<TimedEvent[]>([]);
  const segmentRef = useRef(0);
  const intervalRef = useRef(500);
  const countInRef = useRef(4);
  const scoringBeatsRef = useRef(48);
  const startPerfRef = useRef(0);
  const audioOffsetRef = useRef(0);
  const pausedAccumRef = useRef(0);
  const pauseStartedRef = useRef(0);
  const beatCursorRef = useRef(0);
  const runningRef = useRef(false);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedAtIso = useRef("");
  const configLabelRef = useRef("");

  useFocusMode(phase === "running" || phase === "paused");

  useEffect(() => {
    const cfg = TEMPO_TIERS[tier];
    if (!cfg.bpms.includes(bpm)) setBpm(cfg.bpms[0]);
    if (!cfg.subdivisions.includes(subdivision)) setSubdivision(cfg.subdivisions[0]);
  }, [tier, bpm, subdivision]);

  const finish = useCallback(() => {
    runningRef.current = false;
    scheduler.current.stop();
    const analysis = analyzeTempo(expectedRef.current, tapsRef.current, intervalRef.current);
    const scored = scoreTempo(analysis);
    const durationMs = performance.now() - startPerfRef.current - pausedAccumRef.current;
    const result = recordSession({
      exercise: "tempo-maintain",
      category: "tempo",
      tier,
      startedAt: startedAtIso.current,
      durationMs,
      score: scored.score,
      accuracy: analysis.expectedCount ? analysis.hits.length / analysis.expectedCount : 0,
      avgReactionMs: analysis.meanAbsDeviation || null,
      bestReactionMs: analysis.hits.length ? Math.min(...analysis.hits.map((h) => Math.abs(h.deviation))) : null,
      correct: analysis.hits.filter((h) => h.grade === "perfect" || h.grade === "great").length,
      errors: analysis.missed + analysis.extra + analysis.grades.off + analysis.grades.good,
      breakdown: scored.components,
      stats: {
        bpm,
        meanAbsDeviation: analysis.meanAbsDeviation,
        intervalCv: analysis.intervalCv,
        missed: analysis.missed,
        extra: analysis.extra,
        bpmErrorPct: analysis.bpmErrorPct,
      },
      configLabel: configLabelRef.current,
      perfect: isPerfectTempo(analysis),
    });
    setLastTier("tempo-maintain", tier);
    setLastAnalysis(analysis);
    setOutcome(result);
    setPhase("results");
    updateLive(analysis);
  }, [bpm, recordSession, setLastTier, tier]);

  const updateLive = (a: TempoAnalysis) => {
    const scoredBeats = Math.min(beatCursorRef.current, a.expectedCount);
    const last = a.hits.length ? a.hits[a.hits.length - 1] : null;
    setLive({
      hit: a.hits.length,
      missed: a.missed,
      accuracy: scoredBeats ? a.hits.length / Math.max(scoredBeats, 1) : 0,
      lastGrade: last?.grade ?? null,
      lastDeviation: last?.deviation ?? null,
      offsets: a.hits.map((h) => h.deviation),
    });
  };

  const scheduleFrom = useCallback(
    (audioStart: number, fromBeat: number) => {
      const total = countInRef.current + scoringBeatsRef.current;
      const events = [];
      for (let i = fromBeat; i < total; i++) {
        const time = audioStart + (i - fromBeat) * (intervalRef.current / 1000);
        const isCountIn = i < countInRef.current;
        const accent = (i - countInRef.current) % (subdivision === "triplet" ? 3 : subdivision === "eighth" ? 2 : 1) === 0;
        events.push({
          time,
          play: (t: number) => {
            // Guided count-in is audible; independent scoring beats keep the schedule silent.
            const audible = isCountIn;
            const handle = audible
              ? playClick(t, {
                  accent: isCountIn || accent,
                  sound: settings.metronomeSound,
                  volume: settings.metronomeVolume * settings.masterVolume,
                })
              : undefined;

            const perf = t * 1000 + audioOffsetRef.current;
            if (!isCountIn) {
              expectedRef.current.push({ time: perf, segment: segmentRef.current });
            }
            beatCursorRef.current = i + 1;

            // This runs when the beat is queued, up to a lookahead early. Wait for the moment it is heard.
            const allowFlash = settings.showBeatFlash && (isCountIn || !TEMPO_TIERS[tier].hideVisualGuide);
            const heardIn = perf - performance.now();
            setTimeout(() => {
              if (!runningRef.current) return;
              setRunPhase(isCountIn ? "guided" : "independent");
              if (!allowFlash) return;
              setFlash((f) => f + 1);
              if (flashTimer.current) clearTimeout(flashTimer.current);
              flashTimer.current = setTimeout(() => setFlash(0), 90);
            }, Math.max(0, heardIn));
            if (i + 1 >= total) {
              setTimeout(() => {
                if (runningRef.current) finish();
              }, Math.max(0, heardIn) + intervalRef.current * 0.55);
            }
            return handle;
          },
        });
      }
      scheduler.current.start(events);
    },
    [finish, settings.masterVolume, settings.metronomeSound, settings.metronomeVolume, settings.showBeatFlash, subdivision, tier],
  );

  const start = async () => {
    if (!mayPractice()) return;
    await resumeAudio();
    const c = TEMPO_TIERS[tier];
    const length = SESSION_LENGTHS[settings.sessionLength];
    intervalRef.current = intervalMs(bpm, subdivision);
    countInRef.current = c.countIn;
    scoringBeatsRef.current = length.tempoBeats;
    expectedRef.current = [];
    tapsRef.current = [];
    segmentRef.current = 0;
    beatCursorRef.current = 0;
    pausedAccumRef.current = 0;
    startedAtIso.current = new Date().toISOString();
    startPerfRef.current = performance.now();
    configLabelRef.current = `${bpm} BPM · ${SUBDIVISION_LABEL[subdivision]} · ${TIER_NAMES[tier]}`;
    setLive({ hit: 0, missed: 0, accuracy: 0, lastGrade: null, lastDeviation: null, offsets: [] });
    setElapsed(0);
    setOutcome(null);
    setLastAnalysis(null);
    setProgress(0);
    setRunPhase("guided");
    setPhase("running");
    runningRef.current = true;
    setLastTier("tempo-maintain", tier);

    const ctx = await resumeAudio();
    audioOffsetRef.current = contextToPerformanceOffset(ctx);
    scheduleFrom(ctx.currentTime + 0.08, 0);
  };

  const pause = () => {
    if (phase !== "running") return;
    scheduler.current.stop();
    runningRef.current = false;
    pauseStartedRef.current = performance.now();
    setPhase("paused");
  };

  const resume = async () => {
    if (phase !== "paused") return;
    await resumeAudio();
    pausedAccumRef.current += performance.now() - pauseStartedRef.current;
    segmentRef.current += 1;
    runningRef.current = true;
    setPhase("running");
    const ctx = await resumeAudio();
    audioOffsetRef.current = contextToPerformanceOffset(ctx);
    scheduleFrom(ctx.currentTime + 0.08, beatCursorRef.current);
  };

  const stop = () => {
    runningRef.current = false;
    scheduler.current.stop();
    if (expectedRef.current.length > 0 || tapsRef.current.length > 0) finish();
    else setPhase("setup");
  };

  const registerTap = useCallback(
    (perfTime: number) => {
      if (phase !== "running") return;
      // Ignore taps during count-in (no expected beats yet).
      if (expectedRef.current.length === 0 && beatCursorRef.current <= countInRef.current) return;
      tapsRef.current.push({ time: perfTime + settings.latencyOffsetMs, segment: segmentRef.current });
      const analysis = analyzeTempo(expectedRef.current, tapsRef.current, intervalRef.current);
      updateLive(analysis);
      if (settings.feedbackSounds) {
        const last = analysis.hits[analysis.hits.length - 1];
        if (last && Math.abs(last.tapTime - (perfTime + settings.latencyOffsetMs)) < 2) {
          playFeedback(last.grade === "off" ? "error" : "tick", settings.masterVolume * 0.5);
        }
      }
    },
    [phase, settings.feedbackSounds, settings.latencyOffsetMs, settings.masterVolume],
  );

  useKeyPress((code, e) => {
    if (code === "Space" || code === "Enter") {
      e.preventDefault();
      registerTap(e.timeStamp || performance.now());
    }
  }, phase === "running");

  useEffect(() => {
    if (phase !== "running") return;
    let unsub: (() => void) | undefined;
    let cancelled = false;
    void subscribeMidiNoteOn(() => {
      if (!cancelled) registerTap(performance.now());
    }).then((u) => {
      if (cancelled) u();
      else unsub = u;
    }).catch(() => {});
    return () => {
      cancelled = true;
      unsub?.();
    };
  }, [phase, registerTap]);

  useEffect(() => {
    if (phase !== "running") return;
    const id = setInterval(() => {
      setElapsed(performance.now() - startPerfRef.current - pausedAccumRef.current);
      const played = beatCursorRef.current - countInRef.current;
      setProgress(Math.min(1, Math.max(0, played / (scoringBeatsRef.current || 1))));
    }, 200);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => () => scheduler.current.stop(), []);

  if (phase === "results" && outcome) {
    return (
      <SessionResults outcome={outcome} onRetry={() => setPhase("setup")} dashboardHref="/tempo">
        {lastAnalysis && (
          <Card>
            <CardHeader title={<Caps>Where each tap landed</Caps>} />
            <CardBody>
              <TimingDeviationChart analysis={lastAnalysis} />
            </CardBody>
          </Card>
        )}
      </SessionResults>
    );
  }

  const cfg = TEMPO_TIERS[tier];
  const cue = settings.showTimingOffsets ? timingCue(live.lastDeviation) : null;

  if (phase === "setup") {
    return (
      <div className="mx-auto max-w-3xl">
        {header}
        <Card>
          <CardHeader
            title={<Caps>Maintain the Tempo</Caps>}
            description={`A click counts you in, then stops. Keep tapping on the beat until the session ends.${
              cfg.hideVisualGuide ? " At this level the beat light goes dark too." : ""
            }`}
          />
          <CardBody className="space-y-6">
            <TierSelector
              value={tier}
              unlocked={unlocked}
              onChange={setTier}
              bestByTier={bestByTier}
              progress={progressInfo}
            />
            <SetupField label="Beats per minute">
              <Segmented
                label="Beats per minute"
                value={bpm}
                onChange={setBpm}
                options={cfg.bpms.map((b) => ({ value: b, label: String(b) }))}
              />
            </SetupField>
            {cfg.subdivisions.length > 1 && (
              <SetupField label="Tap on every">
                <Segmented
                  label="Tap on every"
                  value={subdivision}
                  onChange={setSubdivision}
                  options={cfg.subdivisions.map((s) => ({ value: s, label: SUBDIVISION_LABEL[s] }))}
                />
              </SetupField>
            )}
            <Button variant="primary" size="lg" onClick={() => void start()}>
              <Play />
              Start {SESSION_LENGTHS[settings.sessionLength].tempoBeats} beats
            </Button>
          </CardBody>
        </Card>
      </div>
    );
  }

  const guided = runPhase === "guided";
  return (
    <SessionStage
      label={`${bpm} BPM, ${SUBDIVISION_LABEL[subdivision].toLowerCase()}`}
      progress={progress}
      tally={formatClock(elapsed)}
      onEnd={stop}
      footer={
        phase === "running" ? (
          <Button onClick={pause}>
            <Pause />
            Pause
          </Button>
        ) : (
          <Button variant="primary" onClick={() => void resume()}>
            <Play />
            Resume
          </Button>
        )
      }
    >
      <p className="text-center text-lg font-semibold">
        {phase === "paused" ? "Paused" : guided ? "Listen to the count-in" : "Now keep the beat yourself"}
      </p>

      <button
        type="button"
        aria-label="Tap the beat"
        onPointerDown={(e) => {
          e.preventDefault();
          registerTap(performance.now());
        }}
        className={cn(
          "flex size-56 touch-manipulation flex-col items-center justify-center rounded-full transition-[background-color,color,scale] duration-75 select-none active:scale-[0.96] sm:size-64",
          flash > 0 ? "bg-skill text-bg" : "bg-surface text-fg ring-1 ring-inset ring-line-strong",
        )}
      >
        <span className="font-display text-5xl font-semibold tabular">{bpm}</span>
        <span className="text-sm">{guided ? "beats per minute" : "tap here or press space"}</span>
      </button>

      <div className="w-full max-w-md space-y-4">
        {settings.showTimingOffsets && <TimingLane marks={live.offsets} />}
        <p className={cn("min-h-7 text-center text-lg font-semibold", cue?.tone ?? (live.lastGrade ? GRADE_TONE[live.lastGrade] : "text-muted"))}>
          {cue?.label ?? (live.lastGrade ? GRADE_LABEL[live.lastGrade] : "")}
          {settings.showTimingOffsets && live.lastDeviation != null && (
            <span className="ml-2 font-normal text-muted tabular">
              {live.lastDeviation > 0 ? "+" : ""}
              {Math.round(live.lastDeviation)} ms
            </span>
          )}
        </p>
      </div>
    </SessionStage>
  );
}
