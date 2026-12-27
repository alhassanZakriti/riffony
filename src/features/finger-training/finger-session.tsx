"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import { DualHands } from "@/components/hands/hand-svg";
import { PageHeader } from "@/components/training/page-header";
import { SessionResults } from "@/components/training/session-results";
import { SessionStage, SetupField } from "@/components/training/session-stage";
import { TierSelector } from "@/components/training/tier-selector";
import { Button } from "@/components/ui/button";
import { Kbd, Switch } from "@/components/ui/controls";
import { Segmented } from "@/components/ui/segmented";
import { Caps } from "@/components/training/caps";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { playFeedback } from "@/lib/audio/sounds";
import { resumeAudio } from "@/lib/audio/context";
import { SESSION_LENGTHS } from "@/lib/store/defaults";
import { useAppStore, type RecordOutcome } from "@/lib/store";
import { scoreFingers, type FingerTrial } from "@/lib/scoring/fingers";
import { useFocusMode } from "@/hooks/training/use-focus-mode";
import { useKeyPress } from "@/hooks/keyboard/use-key-press";
import { EXERCISE_LABEL } from "@/features/gamification/stats";
import { bestScoreForTier, highestUnlockedTier, TIER_NAMES, tierProgress } from "@/features/gamification/tiers";
import { cn, formatMs, mean, pick } from "@/lib/utils";
import type { FingerId, Tier } from "@/types";
import {
  ALL_FINGERS,
  FINGER_MODE_LABEL,
  HANDS,
  TIER_FINGER_WINDOW,
  assistForTier,
  challengeWindow,
  fingerDisplay,
  fingersForCode,
  poolForMode,
  shortcutFor,
  type FingerMode,
} from "./fingers";

type Phase = "setup" | "countdown" | "running" | "results";

const MODE_STATS: Record<FingerMode, number> = {
  individual: 0,
  random: 1,
  left: 2,
  right: 3,
  challenge: 4,
};

export function FingerSession() {
  const settings = useAppStore((s) => s.settings);
  const sessions = useAppStore((s) => s.sessions);
  const recordSession = useAppStore((s) => s.recordSession);
  const setLastTier = useAppStore((s) => s.setLastTier);
  const unlocked = highestUnlockedTier(sessions, "fingers");
  const lastTier = useAppStore((s) => s.lastTier.fingers ?? 0);
  const progressInfo = tierProgress(sessions, "fingers");
  const bestByTier = bestScoreForTier(sessions, "fingers");
  const updateSettings = useAppStore((s) => s.updateSettings);

  const [tier, setTier] = useState<Tier>(Math.min(lastTier, unlocked) as Tier);
  const assist = assistForTier(tier, {
    showFingerHands: settings.showFingerHands,
    showFingerAnatomicalNames: settings.showFingerAnatomicalNames,
  });
  const [mode, setMode] = useState<FingerMode>("random");
  const [individual, setIndividual] = useState<FingerId>("right-index");
  const [phase, setPhase] = useState<Phase>("setup");
  const [countdown, setCountdown] = useState(3);
  const [target, setTarget] = useState<FingerId | null>(null);
  const [trialIndex, setTrialIndex] = useState(0);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | "missed" | null>(null);
  const [live, setLive] = useState({ correct: 0, errors: 0, lastRt: null as number | null });
  const [outcome, setOutcome] = useState<RecordOutcome | null>(null);

  const trialsRef = useRef<FingerTrial[]>([]);
  const falseStartsRef = useRef(0);
  const promptAtRef = useRef(0);
  const windowMsRef = useRef(1400);
  const missTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const totalTrials = SESSION_LENGTHS[settings.sessionLength].fingerTrials;
  const startedAtIso = useRef("");
  const startPerf = useRef(0);
  const acceptingRef = useRef(false);
  const targetRef = useRef<FingerId | null>(null);
  const indexRef = useRef(0);

  useFocusMode(phase === "countdown" || phase === "running");

  const clearTimers = () => {
    if (missTimer.current) clearTimeout(missTimer.current);
    if (gapTimer.current) clearTimeout(gapTimer.current);
    missTimer.current = null;
    gapTimer.current = null;
  };

  const finish = useCallback(() => {
    clearTimers();
    acceptingRef.current = false;
    const trials = trialsRef.current;
    const scored = scoreFingers(trials, falseStartsRef.current);
    const correct = trials.filter((t) => t.outcome === "correct");
    const rts = correct.map((t) => t.reactionMs!).filter((n) => n != null);
    const result = recordSession({
      exercise: "fingers",
      category: "fingers",
      tier,
      startedAt: startedAtIso.current,
      durationMs: performance.now() - startPerf.current,
      score: scored.score,
      accuracy: trials.length ? correct.length / trials.length : 0,
      avgReactionMs: rts.length ? mean(rts) : null,
      bestReactionMs: rts.length ? Math.min(...rts) : null,
      correct: correct.length,
      errors: trials.length - correct.length,
      breakdown: scored.components,
      stats: {
        mode: MODE_STATS[mode],
        falseStarts: falseStartsRef.current,
        missed: trials.filter((t) => t.outcome === "missed").length,
      },
      configLabel: `${FINGER_MODE_LABEL[mode]} · ${TIER_NAMES[tier]} · ${trials.length} trials`,
      perfect: trials.length > 0 && correct.length === trials.length && falseStartsRef.current === 0,
    });
    setLastTier("fingers", tier);
    setOutcome(result);
    setPhase("results");
    setTarget(null);
  }, [mode, recordSession, setLastTier, tier]);

  const queueNext = useCallback(() => {
    const nextIndex = indexRef.current;
    if (nextIndex >= totalTrials) {
      finish();
      return;
    }
    acceptingRef.current = false;
    setTarget(null);
    targetRef.current = null;
    setFeedback(null);
    gapTimer.current = setTimeout(() => {
      const pool = poolForMode(mode, individual);
      // Avoid immediate repeats when the pool allows it.
      let next = pick(pool);
      if (pool.length > 1 && next === targetRef.current) next = pick(pool.filter((f) => f !== next));
      const base = TIER_FINGER_WINDOW[tier];
      const windowMs = mode === "challenge" ? challengeWindow(base, nextIndex) : base;
      windowMsRef.current = windowMs;
      targetRef.current = next;
      setTarget(next);
      setTrialIndex(nextIndex);
      promptAtRef.current = performance.now();
      acceptingRef.current = true;
      missTimer.current = setTimeout(() => {
        if (!acceptingRef.current) return;
        acceptingRef.current = false;
        trialsRef.current.push({
          target: next,
          pressed: null,
          outcome: "missed",
          reactionMs: null,
          windowMs,
        });
        setLive((l) => ({ ...l, errors: l.errors + 1, lastRt: null }));
        setFeedback("missed");
        if (settings.feedbackSounds) playFeedback("error", settings.masterVolume * 0.45);
        indexRef.current = nextIndex + 1;
        queueNext();
      }, windowMs);
    }, mode === "challenge" ? 280 : 420);
  }, [finish, individual, mode, settings.feedbackSounds, settings.masterVolume, tier, totalTrials]);

  const begin = async () => {
    if (settings.feedbackSounds) await resumeAudio();
    trialsRef.current = [];
    falseStartsRef.current = 0;
    indexRef.current = 0;
    setLive({ correct: 0, errors: 0, lastRt: null });
    setOutcome(null);
    startedAtIso.current = new Date().toISOString();
    startPerf.current = performance.now();
    setLastTier("fingers", tier);
    setPhase("countdown");
    setCountdown(3);
  };

  useEffect(() => {
    if (phase !== "countdown") return;
    if (countdown <= 0) {
      setPhase("running");
      queueNext();
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 700);
    return () => clearTimeout(t);
  }, [phase, countdown, queueNext]);

  useEffect(() => () => clearTimers(), []);

  const onKey = useCallback(
    (code: string, e: KeyboardEvent) => {
      if (phase === "countdown" || (phase === "running" && !acceptingRef.current)) {
        if (phase === "running" || phase === "countdown") {
          e.preventDefault();
          falseStartsRef.current += 1;
        }
        return;
      }
      if (phase !== "running" || !acceptingRef.current || !targetRef.current) return;
      e.preventDefault();

      const pressed = fingersForCode(settings.keyMapping, code);
      if (pressed.length === 0) return;

      acceptingRef.current = false;
      clearTimers();
      const targetId = targetRef.current;
      const rt = performance.now() - promptAtRef.current;
      // Space maps to both thumbs — correct if the instructed thumb is in the pressed set.
      const correct = pressed.includes(targetId);
      trialsRef.current.push({
        target: targetId,
        pressed,
        outcome: correct ? "correct" : "wrong",
        reactionMs: rt,
        windowMs: windowMsRef.current,
      });
      setLive((l) => ({
        correct: l.correct + (correct ? 1 : 0),
        errors: l.errors + (correct ? 0 : 1),
        lastRt: correct ? rt : l.lastRt,
      }));
      setFeedback(correct ? "correct" : "wrong");
      if (settings.feedbackSounds) {
        playFeedback(correct ? "success" : "error", settings.masterVolume * 0.5);
      }
      indexRef.current += 1;
      queueNext();
    },
    [phase, queueNext, settings.feedbackSounds, settings.keyMapping, settings.masterVolume],
  );

  useKeyPress(onKey, phase === "countdown" || phase === "running");

  if (phase === "results" && outcome) {
    return <SessionResults outcome={outcome} onRetry={() => setPhase("setup")} dashboardHref="/fingers" />;
  }

  const display = target ? fingerDisplay(target) : null;
  const progress = totalTrials ? trialIndex / totalTrials : 0;

  if (phase === "setup") {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title="Fingers" description="Train each finger to answer on its own, on either hand." />
        <Card>
          <CardHeader
            title={<Caps>{EXERCISE_LABEL.fingers}</Caps>}
            description="A finger lights up. Press its key as fast as you can without guessing."
          />
          <CardBody className="space-y-6">
            <TierSelector
              value={tier}
              unlocked={unlocked}
              onChange={setTier}
              bestByTier={bestByTier}
              progress={progressInfo}
            />

            <SetupField label="Which fingers">
              <Segmented
                label="Which fingers"
                value={mode}
                onChange={setMode}
                options={(Object.keys(FINGER_MODE_LABEL) as FingerMode[]).map((m) => ({
                  value: m,
                  label: FINGER_MODE_LABEL[m],
                }))}
              />
              {mode === "individual" && (
                <Segmented
                  label="Finger to train"
                  className="mt-2"
                  value={individual}
                  onChange={setIndividual}
                  options={ALL_FINGERS.map((id) => {
                    const d = fingerDisplay(id);
                    return { value: id, label: `${d.hand === "left" ? "Left" : "Right"} ${d.fingerLabel.toLowerCase()}` };
                  })}
                />
              )}
            </SetupField>

            <SetupField label="Your keys">
              <div className="grid gap-x-10 gap-y-4 rounded-lg bg-bg p-4 ring-1 ring-inset ring-line sm:grid-cols-2">
                {HANDS.map((hand) => (
                  <div key={hand}>
                    <div className="mb-2 text-sm text-muted">{hand === "left" ? "Left hand" : "Right hand"}</div>
                    <ul className="flex justify-between gap-2">
                      {ALL_FINGERS.filter((f) => f.startsWith(hand)).map((id) => (
                        <li key={id} className="flex flex-col items-center gap-1.5 text-xs text-muted">
                          <Kbd size="sm">{shortcutFor(settings.keyMapping, id)}</Kbd>
                          {fingerDisplay(id).fingerLabel}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <Link href="/settings" className="inline-flex min-h-11 items-center text-sm text-accent underline-offset-4 hover:underline">
                Change keys in settings
              </Link>
            </SetupField>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium">Show the hands</div>
                <div className="text-sm text-muted">Doesn’t change your score. Harder levels hide them.</div>
              </div>
              <Switch
                label="Show the hands"
                checked={settings.showFingerHands}
                onChange={(v) => updateSettings({ showFingerHands: v })}
              />
            </div>

            <Button variant="primary" size="lg" onClick={() => void begin()}>
              <Play />
              Start {totalTrials} prompts
            </Button>
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <SessionStage
      label={`Prompt ${Math.min(trialIndex + 1, totalTrials)} of ${totalTrials}`}
      progress={progress}
      tally={`${live.correct} correct`}
      onEnd={finish}
    >
      {phase === "countdown" ? (
        <div className="font-display text-6xl font-semibold tabular">{countdown || "Go"}</div>
      ) : (
        <>
          {assist.showHands && <DualHands target={assist.highlightFinger ? target : null} />}
          <div className="text-center">
            {display ? (
              <>
                <p className="text-lg text-muted">{display.handLabel}</p>
                <h1 className="mt-1 font-display text-4xl font-semibold sm:text-5xl">
                  {assist.showPima ? display.pima : display.fingerLabel}
                  {assist.showAnatomicalName && assist.showPima && (
                    <span className="ml-3 text-2xl text-muted">{display.fingerLabel}</span>
                  )}
                </h1>
                {assist.showKeyboardHint && (
                  <div className="mt-4 flex items-center justify-center gap-3 text-base text-muted">
                    Press
                    <Kbd size="lg">
                      {shortcutFor(
                        settings.keyMapping,
                        display.hand === "left" ? `left-${display.finger}` : `right-${display.finger}`,
                      )}
                    </Kbd>
                  </div>
                )}
              </>
            ) : (
              <p className="text-lg text-muted">Get ready</p>
            )}
            <p
              className={cn("mt-5 min-h-7 text-lg font-semibold", feedback === "correct" ? "text-success" : "text-error")}
              role="status"
            >
              {feedback === "correct" && `Correct in ${formatMs(live.lastRt)}`}
              {feedback === "missed" && "Too slow"}
              {feedback === "wrong" && "Wrong key"}
            </p>
          </div>
        </>
      )}
    </SessionStage>
  );
}
