"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Pause, Play } from "lucide-react";
import { Caps } from "@/components/training/caps";
import { PageHeader } from "@/components/training/page-header";
import { SessionResults } from "@/components/training/session-results";
import { SessionStage } from "@/components/training/session-stage";
import { TierSelector } from "@/components/training/tier-selector";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Kbd } from "@/components/ui/controls";
import { midiAtPosition, pitchClassName } from "@/features/fretboard/engine/note-calculator";
import { resolveOpenMidi, STRING_LABELS } from "@/features/fretboard/engine/tuning";
import { bestScoreForTier, highestUnlockedTier, TIER_NAMES, tierProgress } from "@/features/gamification/tiers";
import { useTouchInput } from "@/hooks/use-touch-input";
import { useKeyPress } from "@/hooks/keyboard/use-key-press";
import { useFocusMode } from "@/hooks/training/use-focus-mode";
import { contextToPerformanceOffset, getAudioContext, resumeAudio } from "@/lib/audio/context";
import { LookaheadScheduler, type ScheduledEvent } from "@/lib/audio/scheduler";
import { playDrum, playFeedback, playTone } from "@/lib/audio/sounds";
import { useAppStore, type RecordOutcome } from "@/lib/store";
import { SESSION_LENGTHS } from "@/lib/store/defaults";
import { clamp, cn, mean } from "@/lib/utils";
import type { Tier } from "@/types";
import { mayPractice } from "@/features/billing/plan-store";
import {
  applyRun,
  buildCourse,
  buildFlight,
  judgeGate,
  LANES,
  multiplier,
  NOTE_POINTS,
  RUN_TIERS,
  runClock,
  scoreRun,
  SPARK_POINTS,
  SPEED_UP,
  type FlightItem,
  type Gate,
  type GateResult,
} from "./course";
import { Swipe } from "./swipe";
import type { NeckScene } from "./scene";

type Phase = "setup" | "running" | "paused" | "results";

/** Gates are drawn this many beats before you reach them. */
const VISIBLE_BEATS = 12;
/** Beats flown after the last gate, so its answer can be seen. */
const RUN_OUT_BEATS = 2;

/** One bar of E minor pentatonic per beat of bass, and the run that joins in on top of it. */
const BASS = [28, 28, 31, 28, 33, 31, 28, 26];
const ARPEGGIO = [64, 67, 71, 74, 76, 74, 71, 67];
const SPARK_SCALE = [76, 79, 81, 83, 86, 88, 91, 93];

interface Hud {
  correct: number;
  points: number;
  streak: number;
  message: { text: string; good: boolean } | null;
}

const FRESH_HUD: Hud = { correct: 0, points: 0, streak: 0, message: null };

export function NeckRunSession() {
  const settings = useAppStore((s) => s.settings);
  const allSessions = useAppStore((s) => s.sessions);
  const recordSession = useAppStore((s) => s.recordSession);
  const setLastTier = useAppStore((s) => s.setLastTier);
  const lastTier = useAppStore((s) => s.lastTier["fretboard-run"] ?? 0);
  // Levels here open on Neck Run scores alone.
  const sessions = useMemo(() => allSessions.filter((s) => s.exercise === "fretboard-run"), [allSessions]);
  const unlocked = highestUnlockedTier(sessions, "fretboard");

  const fb = settings.fretboard;
  const openMidi = useMemo(() => resolveOpenMidi(fb.tuningId, fb.customOpenMidi), [fb.tuningId, fb.customOpenMidi]);
  const mirrored = fb.handedness === "left";
  const lanes = useMemo(() => (mirrored ? [...LANES].reverse() : [...LANES]), [mirrored]);
  const noteName = useCallback((pc: number) => pitchClassName(pc, fb.accidentalPreference), [fb.accidentalPreference]);

  const [tier, setTier] = useState<Tier>(Math.min(lastTier, unlocked) as Tier);
  const [phase, setPhase] = useState<Phase>("setup");
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const [called, setCalled] = useState(false);
  const [hud, setHud] = useState<Hud>(FRESH_HUD);
  const [prize, setPrize] = useState({ points: 0, best: 0, sparks: 0, of: 0 });
  const [outcome, setOutcome] = useState<RecordOutcome | null>(null);
  const [missed, setMissed] = useState<GateResult[]>([]);
  const [course, setCourse] = useState<Gate[]>([]);
  const [flight, setFlight] = useState<FlightItem[]>([]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<NeckScene | null>(null);
  const scheduler = useRef(new LookaheadScheduler());
  const resultsRef = useRef<GateResult[]>([]);
  const laneRef = useRef(2);
  const arrivedRef = useRef(0);
  const calledRef = useRef(-1);
  const hudRef = useRef<Hud>(FRESH_HUD);
  const itemRef = useRef({ drawn: 0, passed: 0, caught: 0 });
  const beatRef = useRef(0);
  const drawnRef = useRef(0);
  const startedAt = useRef("");

  const playing = phase === "running" || phase === "paused";
  useFocusMode(playing);

  const cfg = RUN_TIERS[tier];
  const volume = settings.metronomeVolume * settings.masterVolume;
  const lastBeat = course.length ? course[course.length - 1].beat + RUN_OUT_BEATS : 1;
  const clock = useMemo(() => runClock(cfg.bpm, lastBeat), [cfg.bpm, lastBeat]);
  const topBpm = Math.round(cfg.bpm * SPEED_UP);
  const bestPoints = Math.max(0, ...sessions.filter((s) => s.tier === tier).map((s) => s.stats.points ?? 0));

  const finish = useCallback(() => {
    scheduler.current.stop();
    const results = resultsRef.current;
    if (results.length === 0) {
      setPhase("setup");
      return;
    }
    const scored = scoreRun(results);
    const right = results.filter((r) => r.correct);
    const reactions = right.flatMap((r) => (r.reactionMs === null ? [] : [r.reactionMs]));
    // Read the map now: sync may have changed it while the run was going.
    const store = useAppStore.getState();
    store.setFretboardMastery(applyRun(store.fretboardMastery, results, tier));
    const { points } = hudRef.current;
    const { caught } = itemRef.current;
    const sparks = flight.filter((i) => i.kind === "spark").length;
    setPrize({ points, best: bestPoints, sparks: caught, of: sparks });
    const recorded = recordSession({
      exercise: "fretboard-run",
      category: "fretboard",
      tier,
      startedAt: startedAt.current,
      durationMs: clock.timeAt(beatRef.current) * 1000,
      score: scored.score,
      accuracy: right.length / results.length,
      avgReactionMs: reactions.length ? mean(reactions) : null,
      bestReactionMs: reactions.length ? Math.min(...reactions) : null,
      correct: right.length,
      errors: results.length - right.length,
      breakdown: scored.components,
      stats: { bpm: cfg.bpm, gates: results.length, points, sparks: caught },
      configLabel: `${cfg.bpm} to ${topBpm} BPM · ${TIER_NAMES[tier]}`,
      perfect: right.length === results.length && results.length === course.length,
    });
    setLastTier("fretboard-run", tier);
    setMissed(results.filter((r) => !r.correct));
    setOutcome(recorded);
    setPhase("results");
  }, [bestPoints, cfg.bpm, clock, course.length, flight, recordSession, setLastTier, tier, topBpm]);

  const start = async () => {
    if (!mayPractice()) return;
    await resumeAudio();
    const gates = buildCourse({
      tier,
      gates: SESSION_LENGTHS[settings.sessionLength].fretboardTrials,
      openMidi,
      mastery: useAppStore.getState().fretboardMastery,
    });
    setCourse(gates);
    setFlight(buildFlight(gates, tier));
    resultsRef.current = [];
    laneRef.current = 2;
    arrivedRef.current = 0;
    calledRef.current = -1;
    hudRef.current = FRESH_HUD;
    itemRef.current = { drawn: 0, passed: 0, caught: 0 };
    beatRef.current = 0;
    drawnRef.current = 0;
    startedAt.current = new Date().toISOString();
    setIndex(0);
    setCalled(false);
    setHud(FRESH_HUD);
    setFailed(false);
    setReady(false);
    setPhase("running");
  };

  // The scene lives as long as the run does. three.js is only downloaded here.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!playing || !canvas) return;
    let cancelled = false;
    const calm = settings.reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    void import("./scene")
      .then(({ NeckScene }) => NeckScene.create(canvas, { calm }))
      .then((scene) => {
        if (cancelled) {
          scene.dispose();
          return;
        }
        sceneRef.current = scene;
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
      setReady(false);
    };
  }, [playing, settings.reducedMotion]);

  // The run itself: drums on the audio clock, and the picture following what is heard.
  useEffect(() => {
    if (phase !== "running" || !ready) return;
    const ctx = getAudioContext();
    const drums = scheduler.current;
    const from = beatRef.current;
    const zero = ctx.currentTime + 0.25 - clock.timeAt(from);
    const offset = contextToPerformanceOffset(ctx);
    const tune = settings.masterVolume;

    // The band is planned ahead, but each part checks the multiplier as it is about to play.
    const heat = () => multiplier(hudRef.current.streak);
    const events: ScheduledEvent[] = [];
    for (let step = Math.ceil(from * 4); step < lastBeat * 4; step++) {
      const time = zero + clock.timeAt(step / 4);
      const eighth = step / 2;
      if (step % 4 === 0) {
        events.push({ time, play: (t) => playDrum("kick", t, volume * 0.85) });
        if (step % 8 === 4) events.push({ time, play: (t) => playDrum("snare", t, volume * 0.5) });
      }
      if (step % 2 === 0) {
        events.push({ time, play: (t) => playDrum("hat", t, volume * (step % 4 === 2 ? 0.65 : 0.35)) });
        const note = BASS[eighth % BASS.length];
        events.push({ time, play: (t) => (heat() >= 2 ? playTone(note, t, 0.32, tune * 0.55) : undefined) });
      } else {
        events.push({ time, play: (t) => (heat() >= 4 ? playDrum("hat", t, volume * 0.45) : undefined) });
      }
      const high = ARPEGGIO[step % ARPEGGIO.length];
      events.push({ time, play: (t) => (heat() >= 3 ? playTone(high, t, 0.18, tune * 0.13) : undefined) });
    }
    drums.start(events);

    let raf = 0;
    let previous = performance.now();
    const change = (next: Partial<Hud>) => {
      hudRef.current = { ...hudRef.current, ...next };
      sceneRef.current?.setHeat(multiplier(hudRef.current.streak) - 1);
      setHud(hudRef.current);
    };
    sceneRef.current?.setHeat(heat() - 1);

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const scene = sceneRef.current;
      if (!scene) return;
      const now = performance.now();
      const beat = Math.max(from, clock.beatAt((now - offset) / 1000 - zero));
      beatRef.current = beat;

      while (drawnRef.current < course.length && course[drawnRef.current].beat - beat < VISIBLE_BEATS) {
        const gate = course[drawnRef.current++];
        scene.addGate({
          beat: gate.beat,
          names: lanes.map((s) => noteName(midiAtPosition(s, gate.fret, openMidi) % 12)),
          namesShown: cfg.namesShown,
        });
      }

      const items = itemRef.current;
      while (items.drawn < flight.length && flight[items.drawn].beat - beat < VISIBLE_BEATS) {
        const item = flight[items.drawn++];
        scene.addItem(item.beat, item.kind, item.strings.map((s) => lanes.indexOf(s)));
      }
      while (items.passed < flight.length && beat >= flight[items.passed].beat) {
        const item = flight[items.passed++];
        const lane = laneRef.current;
        if (!item.strings.includes(lanes[lane])) continue;
        const { points, streak } = hudRef.current;
        if (item.kind === "spark") {
          items.caught++;
          scene.takeSpark(item.beat, lane);
          playTone(SPARK_SCALE[items.caught % SPARK_SCALE.length], ctx.currentTime, 0.3, tune * 0.28);
          change({ points: points + SPARK_POINTS * multiplier(streak) });
        } else {
          scene.hitBar(lane);
          if (settings.feedbackSounds) playFeedback("error", tune);
          change({ streak: 0, message: { text: streak > 1 ? "Hit a bar. Streak lost" : "Hit a bar", good: false } });
        }
      }

      const results = resultsRef.current;
      const gate = course[results.length];
      if (gate && calledRef.current < results.length && beat >= gate.beat - cfg.callBeats) {
        calledRef.current = results.length;
        setCalled(true);
        if (settings.feedbackSounds) playFeedback("tick", tune);
      }
      if (gate && beat >= gate.beat) {
        const lane = laneRef.current;
        const string = lanes[lane];
        const ms = (b: number) => clock.timeAt(b) * 1000;
        const result = judgeGate(gate, string, {
          calledAt: ms(gate.beat - cfg.callBeats),
          arrivedAt: ms(arrivedRef.current),
          crossedAt: ms(gate.beat),
        });
        results.push(result);
        scene.resolveGate(gate.beat, lane, gate.answers.map((s) => lanes.indexOf(s)));
        const { correct, points, streak } = hudRef.current;
        const name = noteName(gate.pitchClass);
        if (result.correct) {
          const midi = midiAtPosition(string, gate.fret, openMidi);
          const worth = NOTE_POINTS * multiplier(streak + 1);
          playTone(midi, ctx.currentTime, 1.4, tune);
          // A power chord once you are on a roll.
          if (streak >= 1) {
            playTone(midi + 7, ctx.currentTime, 1, tune * 0.45);
            playTone(midi + 12, ctx.currentTime, 1, tune * 0.35);
          }
          change({
            correct: correct + 1,
            points: points + worth,
            streak: streak + 1,
            message: { text: `${name}, +${worth}`, good: true },
          });
        } else {
          if (settings.feedbackSounds) playFeedback("error", tune);
          const where = stringName(gate.answers[0], openMidi, noteName);
          change({ streak: 0, message: { text: `${name} was on the ${where} string`, good: false } });
        }
        setCalled(false);
        setIndex(results.length);
      }

      scene.render(beat, laneRef.current, (now - previous) / 1000);
      previous = now;
      if (beat >= lastBeat) {
        cancelAnimationFrame(raf);
        finish();
      }
    };
    raf = requestAnimationFrame(frame);

    const onHide = () => document.hidden && setPhase("paused");
    document.addEventListener("visibilitychange", onHide);
    return () => {
      cancelAnimationFrame(raf);
      drums.stop();
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [cfg, clock, course, finish, flight, lanes, lastBeat, noteName, openMidi, phase, ready, settings.feedbackSounds, settings.masterVolume, volume]);

  // Leaving the page only hides it, so a run in progress waits, paused, for your return.
  useEffect(() => () => setPhase((p) => (p === "running" ? "paused" : p)), []);

  const resume = async () => {
    // A rebuilt scene starts empty, so draw the gates still ahead.
    if (!sceneRef.current) {
      drawnRef.current = resultsRef.current.length;
      itemRef.current.drawn = itemRef.current.passed;
    }
    await resumeAudio();
    setPhase("running");
  };

  const touch = useTouchInput();
  const swipe = useRef<{ id: number; path: Swipe } | null>(null);

  const steer = (lane: number) => {
    if (phase !== "running") return;
    const next = clamp(lane, 0, 5);
    if (next === laneRef.current) return;
    laneRef.current = next;
    arrivedRef.current = beatRef.current;
  };

  useKeyPress((code, e) => {
    if (code === "ArrowLeft" || code === "KeyA") steer(laneRef.current - 1);
    else if (code === "ArrowRight" || code === "KeyD") steer(laneRef.current + 1);
    else if (/^(Digit|Numpad)[1-6]$/.test(code)) steer(lanes.indexOf(Number(code.slice(-1)) as (typeof lanes)[number]));
    else if (code === "Escape" || code === "KeyP") {
      if (phase === "running") setPhase("paused");
      else void resume();
    } else return;
    e.preventDefault();
  }, playing);

  // A finger slides from string to string. A mouse clicks where it wants to go.
  const onPointerDown = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    if (e.pointerType !== "mouse") swipe.current = { id: e.pointerId, path: new Swipe(e.clientX) };
    else if (sceneRef.current) steer(sceneRef.current.laneAt(e.clientX));
  };
  const onPointerMove = (e: PointerEvent) => {
    if (swipe.current?.id !== e.pointerId) return;
    const steps = swipe.current.path.move(e.clientX);
    if (steps) steer(laneRef.current + steps);
  };
  const onPointerEnd = (e: PointerEvent) => {
    if (swipe.current?.id === e.pointerId) swipe.current = null;
  };

  if (phase === "results" && outcome) {
    return (
      <SessionResults outcome={outcome} onRetry={() => setPhase("setup")} dashboardHref="/fretboard">
        <Card>
          <CardHeader
            title={<Caps>{`${prize.points.toLocaleString()} points`}</Caps>}
            description={
              prize.best === 0
                ? "Your first points at this level."
                : prize.points > prize.best
                  ? `A new best. The old one was ${prize.best.toLocaleString()}.`
                  : `Your best at this level is ${prize.best.toLocaleString()}.`
            }
          />
          <CardBody className="text-sm text-muted">
            You caught {prize.sparks} of {prize.of} sparks. Points are for fun: your score out of 100 comes from the notes.
          </CardBody>
        </Card>
        {missed.length > 0 && (
          <Card>
            <CardHeader title={<Caps>Notes to look at again</Caps>} />
            <CardBody>
              <ul className="divide-y divide-line">
                {missed.map((r) => (
                  <li key={r.gate.beat} className="flex items-baseline justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0">
                    <span className="font-display text-lg font-bold">{noteName(r.gate.pitchClass)}</span>
                    <span className="text-right text-muted">
                      {r.gate.answers.map((s) => stringName(s, openMidi, noteName)).join(" or ")} string, fret {r.gate.fret}
                    </span>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        )}
      </SessionResults>
    );
  }

  if (!playing) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader
          title="Neck Run"
          description="Fly down a guitar neck to a beat. Every fret you pass is one beat."
        />
        <Card className="overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small, already optimised still */}
          <img
            src="/models/neck-run/poster.webp"
            alt="A violet guitar pick flying along six strings toward a row of glowing notes"
            width={1280}
            height={560}
            className="aspect-[16/7] w-full bg-bg object-cover"
          />
          <CardHeader
            title={<Caps>Find the note before the gate</Caps>}
            description="Grab the sparks, then watch for the called note: steer onto the string that has that note before you reach the gate. Right answers in a row multiply your points and bring in the band."
          />
          <CardBody className="space-y-6">
            <TierSelector
              value={tier}
              unlocked={unlocked}
              onChange={setTier}
              bestByTier={bestScoreForTier(sessions, "fretboard-run")}
              progress={tierProgress(sessions, "fretboard")}
            />
            <p className="text-base">
              {cfg.hint} It speeds up from {cfg.bpm} to {topBpm} beats a minute.
              {bestPoints > 0 && ` Your best is ${bestPoints.toLocaleString()} points.`}
            </p>
            <p className="text-sm text-muted">
              {touch ? (
                "Swipe left or right, anywhere on the screen, to move one string. Keep sliding to cross more."
              ) : (
                <>
                  Move with <Kbd size="sm">←</Kbd> <Kbd size="sm">→</Kbd>, jump to a string with <Kbd size="sm">1</Kbd>{" "}
                  to <Kbd size="sm">6</Kbd>, or click where you want to go.
                </>
              )}
            </p>
            <Button variant="primary" size="lg" onClick={() => void start()}>
              <Play />
              Start {SESSION_LENGTHS[settings.sessionLength].fretboardTrials} notes
            </Button>
          </CardBody>
        </Card>
      </div>
    );
  }

  const gate = course[Math.min(index, course.length - 1)];
  const over = index >= course.length;
  const times = multiplier(hud.streak);
  return (
    <div data-theme="dark" className="relative min-h-dvh touch-none overflow-hidden bg-bg text-fg select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
    >
      <canvas ref={canvasRef} className="absolute inset-0 size-full" aria-hidden />
      <div className="relative">
        <SessionStage
          wide
          label={`Note ${Math.min(index + 1, course.length)} of ${course.length}`}
          progress={index / course.length}
          tally={
            <span className="font-display text-xl font-bold text-fg sm:text-2xl">{hud.points.toLocaleString()} points</span>
          }
          onEnd={finish}
          footer={
            phase === "running" && !failed ? (
              <Button onClick={() => setPhase("paused")}>
                <Pause />
                Pause
              </Button>
            ) : undefined
          }
        >
          {failed ? (
            <div className="max-w-md rounded-xl bg-surface p-6 text-center ring-1 ring-inset ring-line">
              <p className="text-lg font-semibold">The 3D view didn’t start</p>
              <p className="mt-2 text-base text-muted">
                Check your connection, and that hardware acceleration is on in your browser’s settings.
              </p>
              <Button variant="primary" size="lg" className="mt-5" onClick={() => setPhase("setup")}>
                Go back
              </Button>
            </div>
          ) : phase === "paused" ? (
            <div className="rounded-xl bg-surface p-6 text-center ring-1 ring-inset ring-line">
              <p className="font-display text-2xl font-bold">Paused</p>
              <Button variant="primary" size="lg" className="mt-5" onClick={() => void resume()}>
                <Play />
                Keep flying
              </Button>
            </div>
          ) : (
            <div className="pointer-events-none mb-auto text-center">
              <p className="text-base font-medium text-fg/80">
                {!ready ? "Loading the neck" : over ? "Last note" : called ? `Find at fret ${gate.fret}` : touch && index === 0 ? "Swipe to grab the sparks" : "Grab the sparks"}
              </p>
              <p
                key={called ? index : "wait"}
                className="note-call min-h-[1em] font-display text-6xl leading-none font-bold sm:text-[7rem]"
                aria-live="assertive"
              >
                {called && !over ? noteName(gate.pitchClass) : ""}
              </p>
              <div className="mt-3 flex min-h-10 items-center justify-center gap-2">
                <p role="status">
                  {hud.message && (
                    <span
                      key={`${index}-${hud.message.text}`}
                      className={cn(
                        "note-call inline-block rounded-full bg-bg/85 px-4 py-1 text-lg font-semibold",
                        hud.message.good ? "text-success" : "text-error",
                      )}
                    >
                      {hud.message.text}
                    </span>
                  )}
                </p>
                {times > 1 && (
                  <span
                    key={times}
                    aria-label={`Points times ${times}`}
                    className="note-call rounded-full bg-fg px-3 py-1 font-display text-lg font-bold text-bg"
                  >
                    ×{times}
                  </span>
                )}
              </div>
            </div>
          )}
        </SessionStage>
      </div>
    </div>
  );
}

/** "Low E" and "High E" in standard tuning; the open note otherwise. */
function stringName(
  string: (typeof LANES)[number],
  openMidi: ReturnType<typeof resolveOpenMidi>,
  noteName: (pc: number) => string,
) {
  const open = noteName(openMidi[6 - string] % 12);
  if (STRING_LABELS[string].endsWith(open)) return STRING_LABELS[string];
  return string === 6 ? `low ${open}` : string === 1 ? `high ${open}` : open;
}
