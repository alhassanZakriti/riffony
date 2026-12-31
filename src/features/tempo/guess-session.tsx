"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { Play, RotateCcw } from "lucide-react";
import { SessionResults } from "@/components/training/session-results";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/controls";
import { SessionStage } from "@/components/training/session-stage";
import { TimingLane } from "@/components/training/timing-lane";
import { TierSelector } from "@/components/training/tier-selector";
import { Caps } from "@/components/training/caps";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { resumeAudio } from "@/lib/audio/context";
import { LookaheadScheduler } from "@/lib/audio/scheduler";
import { playDrum, playFeedback } from "@/lib/audio/sounds";
import { SESSION_LENGTHS } from "@/lib/store/defaults";
import { useAppStore, type RecordOutcome } from "@/lib/store";
import { guessErrorPct, scoreGuess, type GuessRound } from "@/lib/scoring/guess";
import { SCORING } from "@/lib/scoring/weights";
import { useFocusMode } from "@/hooks/training/use-focus-mode";
import { bestScoreForTier, highestUnlockedTier, TIER_NAMES, tierProgress } from "@/features/gamification/tiers";
import { pick, round } from "@/lib/utils";
import type { Tier } from "@/types";
import { mayPractice } from "@/features/billing/plan-store";
import { GUESS_PATTERN_LABEL, TEMPO_TIERS, type GuessPatternId } from "./config";
import { expandPattern } from "./patterns";

type Phase = "setup" | "listening" | "answer" | "feedback" | "results";

export function GuessTempoSession({ header }: { header?: ReactNode }) {
  const settings = useAppStore((s) => s.settings);
  const sessions = useAppStore((s) => s.sessions);
  const recordSession = useAppStore((s) => s.recordSession);
  const setLastTier = useAppStore((s) => s.setLastTier);
  const unlocked = highestUnlockedTier(sessions, "tempo");
  const lastTier = useAppStore((s) => s.lastTier["tempo-guess"] ?? 0);
  const progressInfo = tierProgress(sessions, "tempo");
  const bestByTier = bestScoreForTier(sessions, "tempo-guess");

  const [tier, setTier] = useState<Tier>(Math.min(lastTier, unlocked) as Tier);
  const [phase, setPhase] = useState<Phase>("setup");
  const [guess, setGuess] = useState(100);
  const [feedback, setFeedback] = useState<{ actual: number; error: number; credit: number } | null>(null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [outcome, setOutcome] = useState<RecordOutcome | null>(null);

  const scheduler = useRef(new LookaheadScheduler());
  const roundsRef = useRef<GuessRound[]>([]);
  const currentRef = useRef<{ bpm: number; pattern: GuessPatternId; replays: number } | null>(null);
  const startedAtIso = useRef("");
  const startPerf = useRef(0);
  const listenTimer = useRef<number | undefined>(undefined);
  const totalRounds = SESSION_LENGTHS[settings.sessionLength].guessRounds;

  useFocusMode(phase === "listening" || phase === "answer" || phase === "feedback");

  const bpmPool = useMemo(() => {
    const base = TEMPO_TIERS[tier].bpms;
    // Intermediate+ can land between the preset marks.
    if (tier >= 2) {
      const extra: number[] = [];
      for (let b = base[0]; b <= base[base.length - 1]; b += 5) extra.push(b);
      return extra;
    }
    return [...base];
  }, [tier]);

  const playRound = async (replay = false) => {
    await resumeAudio();
    const cfg = TEMPO_TIERS[tier];
    if (!replay || !currentRef.current) {
      currentRef.current = {
        bpm: pick(bpmPool),
        pattern: pick(cfg.patterns),
        replays: 0,
      };
    } else {
      currentRef.current.replays += 1;
    }
    const { bpm, pattern } = currentRef.current;
    const ctx = await resumeAudio();
    const bars = tier >= 2 ? 2 : 3;
    const events = expandPattern(pattern, bars, bpm, ctx.currentTime + 0.12).map((e) => ({
      time: e.time,
      play: (t: number) => playDrum(e.voice, t, settings.masterVolume * 0.7),
    }));
    scheduler.current.stop();
    scheduler.current.start(events);
    setPhase("listening");
    const durationMs = bars * 4 * (60_000 / bpm) + 200;
    window.clearTimeout(listenTimer.current);
    listenTimer.current = window.setTimeout(() => {
      scheduler.current.stop();
      setPhase((p) => (p === "listening" ? "answer" : p));
    }, durationMs);
  };

  const begin = () => {
    if (!mayPractice()) return;
    roundsRef.current = [];
    setRoundIndex(0);
    setOutcome(null);
    setFeedback(null);
    startedAtIso.current = new Date().toISOString();
    startPerf.current = performance.now();
    setLastTier("tempo-guess", tier);
    void playRound(false);
  };

  const submit = () => {
    const cur = currentRef.current;
    if (!cur) return;
    const round: GuessRound = {
      actualBpm: cur.bpm,
      guessBpm: guess,
      pattern: cur.pattern,
      replays: cur.replays,
    };
    roundsRef.current.push(round);
    const error = guessErrorPct(round);
    const credit = Math.max(0, 1 - error / SCORING.guess.zeroAtPct);
    setFeedback({ actual: cur.bpm, error, credit });
    if (settings.feedbackSounds) {
      playFeedback(error <= SCORING.guess.precisePct ? "success" : error <= SCORING.guess.accuratePct ? "tick" : "error", settings.masterVolume * 0.55);
    }
    setPhase("feedback");
  };

  const next = () => {
    if (roundsRef.current.length >= totalRounds) {
      const scored = scoreGuess(roundsRef.current);
      const preciseRounds = roundsRef.current.filter((r) => guessErrorPct(r) <= SCORING.guess.precisePct).length;
      const result = recordSession({
        exercise: "tempo-guess",
        category: "tempo",
        tier,
        startedAt: startedAtIso.current,
        durationMs: performance.now() - startPerf.current,
        score: scored.score,
        accuracy: scored.components.find((c) => c.id === "estimation")?.value ?? 0,
        avgReactionMs: null,
        bestReactionMs: null,
        correct: roundsRef.current.filter((r) => guessErrorPct(r) <= SCORING.guess.accuratePct).length,
        errors: roundsRef.current.filter((r) => guessErrorPct(r) > SCORING.guess.accuratePct).length,
        breakdown: scored.components,
        stats: {
          rounds: roundsRef.current.length,
          preciseRounds,
          meanErrorPct: roundsRef.current.reduce((s, r) => s + guessErrorPct(r), 0) / roundsRef.current.length,
        },
        configLabel: `${TIER_NAMES[tier]} · ${totalRounds} rounds`,
        perfect: preciseRounds === roundsRef.current.length && roundsRef.current.length > 0,
      });
      setOutcome(result);
      setPhase("results");
      return;
    }
    setRoundIndex(roundsRef.current.length);
    setFeedback(null);
    void playRound(false);
  };

  if (phase === "results" && outcome) {
    return <SessionResults outcome={outcome} onRetry={() => setPhase("setup")} dashboardHref="/tempo" />;
  }

  if (phase === "setup") {
    return (
      <div className="mx-auto max-w-3xl">
        {header}
        <Card>
          <CardHeader title={<Caps>Guess the Tempo</Caps>} description="Listen to a short groove, then say how many beats per minute it was." />
          <CardBody className="space-y-6">
            <TierSelector
              value={tier}
              unlocked={unlocked}
              onChange={setTier}
              bestByTier={bestByTier}
              progress={progressInfo}
            />
            <Button variant="primary" size="lg" onClick={begin}>
              <Play />
              Start {totalRounds} rounds
            </Button>
          </CardBody>
        </Card>
      </div>
    );
  }

  const leave = () => {
    window.clearTimeout(listenTimer.current);
    scheduler.current.stop();
    setFeedback(null);
    setPhase("setup");
  };
  const replaysLeft = 2 - (currentRef.current?.replays ?? 0);

  return (
    <SessionStage
      label={`Round ${Math.min(roundIndex + 1, totalRounds)} of ${totalRounds}`}
      progress={(roundIndex + (phase === "feedback" ? 1 : 0)) / totalRounds}
      tally={currentRef.current && phase !== "listening" ? GUESS_PATTERN_LABEL[currentRef.current.pattern] : undefined}
      onEnd={leave}
    >
      <h1 className="font-display text-2xl font-semibold sm:text-3xl">
        {phase === "listening" ? "Listen" : phase === "answer" ? "How fast was it?" : "It was"}
      </h1>

      {phase === "listening" && (
        <div className="flex h-24 items-center gap-3" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="h-16 w-3 animate-pulse rounded-full bg-skill motion-reduce:animate-none in-data-[reduced-motion=true]:animate-none" style={{ animationDelay: `${i * 180}ms` }} />
          ))}
        </div>
      )}

      {phase === "answer" && (
        <>
          <p>
            <span className="font-display text-6xl font-semibold tabular">{guess}</span>
            <span className="ml-3 text-lg text-muted">BPM</span>
          </p>
          <div className="flex w-full max-w-md items-center gap-2">
            <Button size="icon" className="size-11" aria-label="One slower" onClick={() => setGuess((g) => Math.max(40, g - 1))}>
              −
            </Button>
            <Slider className="flex-1" label="BPM guess" min={40} max={180} step={1} value={guess} onChange={setGuess} />
            <Button size="icon" className="size-11" aria-label="One faster" onClick={() => setGuess((g) => Math.min(180, g + 1))}>
              +
            </Button>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="ghost" size="lg" onClick={() => void playRound(true)} disabled={replaysLeft <= 0}>
              <RotateCcw />
              Hear it again ({replaysLeft} left)
            </Button>
            <Button variant="primary" size="lg" onClick={submit}>
              Lock in {guess}
            </Button>
          </div>
        </>
      )}

      {phase === "feedback" && feedback && (
        <>
          <p>
            <span className="font-display text-6xl font-semibold tabular">{feedback.actual}</span>
            <span className="ml-3 text-lg text-muted">BPM</span>
          </p>
          <TimingLane
            className="max-w-md"
            marks={[guess - feedback.actual]}
            span={40}
            tolerance={(feedback.actual * SCORING.guess.accuratePct) / 100}
            leftLabel="Too slow"
            centerLabel="Spot on"
            rightLabel="Too fast"
          />
          <p className="text-lg text-muted" role="status">
            You said {guess}, {feedback.error === 0 ? "exactly right" : `${round(feedback.error, 1)}% off`}.
          </p>
          <Button variant="primary" size="lg" onClick={next} autoFocus>
            {roundsRef.current.length >= totalRounds ? "See results" : "Next round"}
          </Button>
        </>
      )}
    </SessionStage>
  );
}
