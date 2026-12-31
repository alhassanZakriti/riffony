"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { HelpCircle, Lock, Play, SkipForward } from "lucide-react";
import { PageHeader } from "@/components/training/page-header";
import { SessionResults } from "@/components/training/session-results";
import { Button } from "@/components/ui/button";
import { SessionStage, SetupField } from "@/components/training/session-stage";
import { toast } from "@/components/ui/toast";
import { Segmented } from "@/components/ui/segmented";
import { Caps } from "@/components/training/caps";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { resumeAudio } from "@/lib/audio/context";
import { INSTRUMENTS } from "@/lib/audio/instruments";
import { describeMicError, MicrophoneInput } from "@/lib/audio/microphone";
import { PitchEngine } from "@/lib/audio/pitch-engine";
import { playFeedback, playTone } from "@/lib/audio/sounds";
import { scoreFretboard } from "@/lib/scoring/fretboard";
import { SESSION_LENGTHS } from "@/lib/store/defaults";
import { useAppStore, type RecordOutcome } from "@/lib/store";
import { useFocusMode } from "@/hooks/training/use-focus-mode";
import { cn, formatClock, mean } from "@/lib/utils";
import type { Tier } from "@/types";
import { mayPractice } from "@/features/billing/plan-store";
import { GuitarFretboard, highlightsFromPositions, type FretHighlight } from "./components/guitar-fretboard";
import { FretboardHeatmap } from "./components/fretboard-heatmap";
import {
  validateFind,
  validateFindAll,
  validateIdentify,
  validateOctave,
} from "./engine/answer-validator";
import { highestUnlockedStage, STAGES, stageProgress } from "./engine/curriculum";
import { defaultStageForMode, generateQuestion } from "./engine/exercise-generator";
import { applyRecalls, countMastered, weakestStrings } from "./engine/mastery";
import { noteAt, positionsEqual } from "./engine/note-calculator";
import { resolveOpenMidi, STRING_LABELS } from "./engine/tuning";
import type { CurriculumStage, FretboardMode, FretboardQuestion, FretPosition, GuitarString } from "./types";
import { positionKey } from "./types";

type Phase = "setup" | "running" | "feedback" | "results";

function skipTargets(q: FretboardQuestion): { masteryPositions: FretPosition[]; revealed: FretPosition[] } {
  switch (q.kind) {
    case "identify":
    case "challenge-identify":
    case "play":
      return { masteryPositions: [q.target], revealed: [q.target] };
    case "octave":
    case "challenge-octave":
      return { masteryPositions: [q.reference], revealed: [q.reference, ...q.valid] };
    case "find":
    case "challenge-find":
    case "find-all":
      return { masteryPositions: q.valid.slice(0, 1), revealed: q.valid };
  }
}

const MODE_LABEL: Record<FretboardMode, string> = {
  identify: "Name the note",
  find: "Find a note",
  "find-all": "Find every one",
  octave: "Octaves",
  challenge: "Challenge",
  play: "Play guitar",
};

const MODE_STAT: Record<FretboardMode, number> = {
  identify: 0,
  find: 1,
  "find-all": 2,
  octave: 3,
  challenge: 4,
  play: 5,
};

/** A short first go. The caller shows its own way in, and its own results once the session is recorded. */
export interface FretboardTrialOptions {
  questions: number;
  onFinish: () => void;
  Intro: ComponentType<{ onStart: () => void }>;
}

export function FretboardSession({
  weakOnly = false,
  trial,
}: {
  weakOnly?: boolean;
  trial?: FretboardTrialOptions;
}) {
  const settings = useAppStore((s) => s.settings);
  const mastery = useAppStore((s) => s.fretboardMastery);
  const setMastery = useAppStore((s) => s.setFretboardMastery);
  const recordSession = useAppStore((s) => s.recordSession);
  const setLastTier = useAppStore((s) => s.setLastTier);

  const fb = settings.fretboard;
  const openMidi = useMemo(
    () => resolveOpenMidi(fb.tuningId, fb.customOpenMidi),
    [fb.tuningId, fb.customOpenMidi],
  );
  const unlockedStage = highestUnlockedStage(mastery);

  const [stage, setStage] = useState<CurriculumStage>(unlockedStage);
  const [mode, setMode] = useState<FretboardMode>("identify");
  const [phase, setPhase] = useState<Phase>("setup");
  const [question, setQuestion] = useState<FretboardQuestion | null>(null);
  const [selected, setSelected] = useState<FretPosition[]>([]);
  const [highlights, setHighlights] = useState<Partial<Record<string, FretHighlight>>>({});
  const [feedback, setFeedback] = useState<{ correct: boolean; detail: string } | null>(null);
  const [usedHint, setUsedHint] = useState(false);
  const [index, setIndex] = useState(0);
  const [live, setLive] = useState({ correct: 0, errors: 0 });
  const [elapsed, setElapsed] = useState(0);
  const [outcome, setOutcome] = useState<RecordOutcome | null>(null);
  const [showNames, setShowNames] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const trialsRef = useRef<{ correct: boolean; reactionMs: number | null; usedHint: boolean; positions: FretPosition[] }[]>([]);
  const masteryRef = useRef(mastery);
  const promptAt = useRef(0);
  const recentKeys = useRef<string[]>([]);
  const startedAtIso = useRef("");
  const startPerf = useRef(0);
  const engineRef = useRef<PitchEngine | null>(null);
  const totalTrials = trial?.questions ?? SESSION_LENGTHS[settings.sessionLength].fretboardTrials;
  const stageDef = STAGES[stage - 1];

  useFocusMode(phase === "running" || phase === "feedback");
  useEffect(() => {
    masteryRef.current = mastery;
  }, [mastery]);

  useEffect(() => {
    if (stage > unlockedStage) setStage(unlockedStage);
  }, [unlockedStage, stage]);

  useEffect(() => {
    if (!stageDef.modes.includes(mode)) setMode(stageDef.modes[0]);
  }, [stageDef, mode]);

  const disposeMic = () => {
    engineRef.current?.dispose();
    engineRef.current = null;
  };

  useEffect(() => () => disposeMic(), []);

  const paintQuestion = useCallback((q: FretboardQuestion) => {
    if (q.kind === "identify" || q.kind === "challenge-identify" || q.kind === "play") {
      setHighlights(highlightsFromPositions([q.target], "prompt"));
    } else if (q.kind === "octave" || q.kind === "challenge-octave") {
      setHighlights(highlightsFromPositions([q.reference], "reference"));
    } else {
      setHighlights({});
    }
  }, []);

  const finishRef = useRef<(map: typeof mastery) => void>(() => {});

  const nextQuestion = useCallback(
    (masteryMap: typeof mastery, trialIndex: number) => {
      if (trialIndex >= totalTrials) {
        finishRef.current(masteryMap);
        return;
      }
      const ctxStage = defaultStageForMode(mode, stage);
      let enabled = fb.enabledStrings.filter((s) => ctxStage.strings.includes(s as GuitarString)) as GuitarString[];
      if (weakOnly) {
        const weak = weakestStrings(masteryMap).filter((w) => w.samples > 0).slice(0, 2).map((w) => w.string as GuitarString);
        if (weak.length) enabled = enabled.filter((s) => weak.includes(s));
      }
      const q = generateQuestion({
        openMidi,
        preference: fb.accidentalPreference,
        stage: ctxStage,
        mode,
        mastery: masteryMap,
        enabledStrings: enabled.length ? enabled : (ctxStage.strings as GuitarString[]),
        minFret: fb.minFret,
        maxFret: Math.min(fb.maxFret, fb.fretCount),
        recentKeys: recentKeys.current,
      });
      setQuestion(q);
      setSelected([]);
      setFeedback(null);
      setUsedHint(false);
      setIndex(trialIndex);
      promptAt.current = performance.now();
      paintQuestion(q);
      setPhase("running");

      if (q.kind === "play") {
        void ensureMic().then((ok) => {
          if (!ok) return;
          engineRef.current?.resetTracking();
        });
      }
    },
    // finish/ensureMic defined below — kept stable via refs pattern for session flow
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fb, mode, openMidi, paintQuestion, stage, totalTrials, weakOnly],
  );

  const nextQuestionRef = useRef(nextQuestion);
  nextQuestionRef.current = nextQuestion;

  const finish = (masteryMap: typeof mastery) => {
    disposeMic();
    const trials = trialsRef.current;
    // Left early: a try only counts once every question is answered.
    if (trial && trials.length < totalTrials) {
      setPhase("setup");
      setQuestion(null);
      return;
    }
    trial?.onFinish();
    const scored = scoreFretboard(trials);
    const correct = trials.filter((t) => t.correct);
    const rts = correct.map((t) => t.reactionMs!).filter((n) => n != null);
    const strings = new Set(trials.flatMap((t) => t.positions.map((p) => p.string)));
    const openCorrect = trials.filter(
      (t) => t.correct && t.positions.some((p) => p.fret === 0),
    ).length;
    const weak = weakestStrings(masteryMap).find((w) => w.samples > 0);
    const progress = stageProgress(masteryMap, stage);
    const result = recordSession({
      exercise: "fretboard",
      category: "fretboard",
      tier: Math.min(3, Math.max(0, stage - 1)) as Tier,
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
        mode: MODE_STAT[mode],
        stage,
        mastered: countMastered(masteryMap),
        stageMastered: progress.mastered,
        stringsTouched: strings.size,
        openStringCorrect: openCorrect,
        weakestString: weak?.string ?? 0,
        hints: trials.filter((t) => t.usedHint).length,
      },
      configLabel: `${MODE_LABEL[mode]} · Stage ${stage} · ${STAGES[stage - 1].title}`,
      perfect: trials.length > 0 && correct.length === trials.length && trials.every((t) => !t.usedHint),
    });
    setLastTier("fretboard", Math.min(3, Math.max(0, stage - 1)) as Tier);
    setMastery(masteryMap);
    setOutcome(result);
    setPhase("results");
    setQuestion(null);
  };
  finishRef.current = finish;

  const ensureMic = async () => {
    setMicError(null);
    if (engineRef.current) return true;
    try {
      await resumeAudio();
      const mic = await MicrophoneInput.open(INSTRUMENTS.guitar, settings.audioInputDeviceId || undefined);
      const engine = new PitchEngine(mic, INSTRUMENTS.guitar, settings.noiseGate);
      engineRef.current = engine;
      engine.onStableNote((note) => {
        const q = questionRef.current;
        if (!q || q.kind !== "play" || phaseRef.current !== "running") return;
        const targetMidi = q.targetMidi;
        const sameClass = ((note.midi % 12) + 12) % 12 === ((targetMidi % 12) + 12) % 12;
        const exact = note.midi === targetMidi;
        settleAnswer(exact || sameClass, exact
          ? "Correct pitch."
          : sameClass
            ? "Right pitch class, different octave — accepted for this drill."
            : `Heard a different pitch. Target was ${q.noteName}.`, [q.target]);
      });
      engine.start();
      return true;
    } catch (err) {
      setMicError(describeMicError(err));
      return false;
    }
  };

  const questionRef = useRef(question);
  const phaseRef = useRef(phase);
  questionRef.current = question;
  phaseRef.current = phase;

  const settleAnswer = (correct: boolean, detail: string, masteryPositions: FretPosition[], revealed: FretPosition[] = masteryPositions) => {
    if (phaseRef.current !== "running") return;
    const rt = performance.now() - promptAt.current;
    const hint = usedHint;
    trialsRef.current.push({ correct, reactionMs: rt, usedHint: hint, positions: masteryPositions });
    const nextMap = applyRecalls(masteryRef.current, masteryPositions, correct && !hint, hint ? null : rt);
    // Hints still update attempts lightly as incorrect-leaning learning signal when wrong;
    // when correct with hint, apply with reduced benefit by treating as correct but we already pass correct.
    masteryRef.current = nextMap;
    setMastery(nextMap);

    for (const p of masteryPositions) recentKeys.current = [...recentKeys.current.slice(-8), positionKey(p)];

    let hl: Partial<Record<string, FretHighlight>> = {};
    if (correct) hl = highlightsFromPositions(revealed, "correct");
    else {
      hl = highlightsFromPositions(revealed, "correct");
      for (const p of selected) {
        if (!revealed.some((r) => positionsEqual(r, p))) hl[positionKey(p)] = "incorrect";
      }
    }
    setHighlights(hl);
    setFeedback({ correct, detail });
    setLive((l) => ({ correct: l.correct + (correct ? 1 : 0), errors: l.errors + (correct ? 0 : 1) }));
    if (settings.feedbackSounds) {
      void resumeAudio().then(() => playFeedback(correct ? "success" : "error", settings.masterVolume * 0.5));
    }
    setPhase("feedback");
  };

  const begin = async () => {
    if (!trial && !mayPractice()) return;
    if (settings.feedbackSounds) await resumeAudio();
    trialsRef.current = [];
    recentKeys.current = [];
    masteryRef.current = mastery;
    setLive({ correct: 0, errors: 0 });
    setOutcome(null);
    setElapsed(0);
    startedAtIso.current = new Date().toISOString();
    startPerf.current = performance.now();
    nextQuestionRef.current(mastery, 0);
  };

  useEffect(() => {
    if (phase !== "running" && phase !== "feedback") return;
    const id = setInterval(() => setElapsed(performance.now() - startPerf.current), 250);
    return () => clearInterval(id);
  }, [phase]);

  const onFretClick = (pos: FretPosition) => {
    if (phase !== "running" || !question) return;
    const q = question;

    if (q.kind === "identify" || q.kind === "challenge-identify" || q.kind === "play") {
      // Clicking the prompted fret plays a reference tone (study aid), not an answer.
      void resumeAudio().then((ctx) => {
        const n = noteAt(pos, openMidi, fb.accidentalPreference);
        playTone(n.midi, ctx.currentTime + 0.01, 0.4, settings.masterVolume * 0.45);
      });
      return;
    }

    if (q.kind === "find" || q.kind === "challenge-find") {
      const next = [pos];
      setSelected(next);
      setHighlights(highlightsFromPositions(next, "selected"));
      const result = validateFind(q, next);
      settleAnswer(result.correct, result.detail, result.masteryPositions, result.revealed);
      return;
    }

    if (q.kind === "octave" || q.kind === "challenge-octave") {
      setSelected([pos]);
      const result = validateOctave(q, pos);
      settleAnswer(result.correct, result.detail, result.masteryPositions, result.revealed);
      return;
    }

    if (q.kind === "find-all") {
      const exists = selected.some((p) => positionsEqual(p, pos));
      const next = exists ? selected.filter((p) => !positionsEqual(p, pos)) : [...selected, pos];
      setSelected(next);
      setHighlights(highlightsFromPositions(next, "selected"));
    }
  };

  const submitFindAll = () => {
    if (!question || question.kind !== "find-all") return;
    const result = validateFindAll(question, selected);
    settleAnswer(result.correct, result.detail, result.masteryPositions, result.revealed);
  };

  const submitIdentify = (name: string) => {
    if (!question || (question.kind !== "identify" && question.kind !== "challenge-identify")) return;
    const result = validateIdentify(question, name);
    settleAnswer(result.correct, result.detail, result.masteryPositions, result.revealed);
  };

  const useHint = () => {
    if (!question || usedHint || phase !== "running") return;
    setUsedHint(true);
    if (question.kind === "identify" || question.kind === "challenge-identify") {
      // Reveal string label only — not the note name.
      setFeedback({ correct: false, detail: `Start from the open ${STRING_LABELS[question.target.string]} string and count up.` });
    } else if (question.kind === "find" || question.kind === "challenge-find") {
      const hintPos = question.valid[0];
      if (hintPos) setHighlights((h) => ({ ...h, [positionKey(hintPos)]: "hint" }));
    } else if (question.kind === "octave" || question.kind === "challenge-octave") {
      setFeedback({ correct: false, detail: question.explanation });
    } else if (question.kind === "find-all") {
      const missing = question.valid.find((p) => !selected.some((s) => positionsEqual(s, p)));
      if (missing) setHighlights((h) => ({ ...h, [positionKey(missing)]: "hint" }));
    }
  };

  const continueAfterFeedback = () => {
    nextQuestionRef.current(masteryRef.current, index + 1);
  };

  if (phase === "results" && outcome) {
    return (
      <SessionResults outcome={outcome} onRetry={() => setPhase("setup")} dashboardHref="/fretboard">
        <Card>
          <CardHeader title={<Caps>What you know so far</Caps>} />
          <CardBody>
            <FretboardHeatmap
              openMidi={openMidi}
              mastery={mastery}
              fretCount={fb.fretCount}
              preference={fb.accidentalPreference}
              handedness={fb.handedness}
            />
          </CardBody>
        </Card>
      </SessionResults>
    );
  }

  if (phase === "setup" || !question) {
    if (trial) return <trial.Intro onStart={() => void begin()} />;
    return (
      <div className="mx-auto max-w-5xl">
        <PageHeader title="Fretboard" description="Get to know the neck until every note comes to you without counting frets." />
        <Card>
          <CardHeader
            title={`Stage ${stage}: ${stageDef.title}`}
            description={`You know ${countMastered(mastery)} ${countMastered(mastery) === 1 ? "position" : "positions"} by heart.`}
          />
          <CardBody className="space-y-6">
            <SetupField label="Stage">
              <div role="radiogroup" aria-label="Stage" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {STAGES.map((s) => {
                  const locked = s.stage > unlockedStage;
                  const isSelected = s.stage === stage;
                  const prog = stageProgress(mastery, s.stage);
                  return (
                    <button
                      key={s.stage}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-disabled={locked || undefined}
                      onClick={() => {
                        if (locked) {
                          toast(`Learn about 70% of stage ${s.stage - 1} to open ${s.title}.`);
                          return;
                        }
                        setStage(s.stage);
                      }}
                      className={cn(
                        "flex min-h-20 flex-col rounded-lg px-4 py-3 text-left transition-colors",
                        locked
                          ? "cursor-not-allowed text-subtle ring-1 ring-inset ring-line"
                          : isSelected
                            ? "bg-elevated shadow-[inset_0_0_0_2px_var(--accent)]"
                            : "bg-bg ring-1 ring-inset ring-line hover:bg-elevated",
                      )}
                    >
                      <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                        {s.title}
                        {locked && <Lock className="size-3.5 shrink-0" aria-label="Locked" />}
                      </span>
                      <span className={cn("mt-auto pt-1 text-xs", !locked && "text-muted")}>
                        {locked ? `Stage ${s.stage}` : `${prog.mastered} of ${prog.total} learned`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </SetupField>

            <SetupField label="How to practice">
              <Segmented
                label="How to practice"
                value={mode}
                onChange={setMode}
                options={stageDef.modes.map((m) => ({ value: m, label: MODE_LABEL[m] }))}
              />
            </SetupField>

            {micError && (
              <p role="alert" className="rounded-lg bg-error/12 px-4 py-3 ring-1 ring-inset ring-error/30 text-sm text-error">
                {micError}
              </p>
            )}

            <Button variant="primary" size="lg" onClick={() => void begin()}>
              <Play />
              Start {totalTrials} questions
            </Button>
          </CardBody>
        </Card>

        <section
          className="mt-4 rounded-xl bg-surface p-5 ring-1 ring-inset ring-line sm:p-6"
          aria-labelledby="explore-heading"
        >
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="explore-heading" className="heading-caps text-lg">
                Look around the neck
              </h2>
              <p className="text-sm text-muted">Press any fret to hear it.</p>
            </div>
            <Button size="sm" onClick={() => setShowNames((v) => !v)}>
              {showNames ? "Hide note names" : "Show note names"}
            </Button>
          </div>
          <GuitarFretboard
            openMidi={openMidi}
            fretCount={fb.fretCount}
            preference={fb.accidentalPreference}
            handedness={fb.handedness}
            showNoteNames={showNames}
            interactive
            onSelect={(pos) => {
              void resumeAudio().then((ctx) => {
                const n = noteAt(pos, openMidi, fb.accidentalPreference);
                playTone(n.midi, ctx.currentTime + 0.01, 0.45, settings.masterVolume * 0.5);
              });
            }}
          />
        </section>
      </div>
    );
  }

  const answered = index + (phase === "feedback" ? 1 : 0);
  return (
    <SessionStage
      wide
      label={`Question ${index + 1} of ${totalTrials}`}
      progress={answered / totalTrials}
      tally={`${live.correct} correct, ${formatClock(elapsed)}`}
      onEnd={() => finish(masteryRef.current)}
    >
      <div className="text-center">
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">{question.prompt}</h1>
        <p
          role="status"
          className={cn(
            "mt-3 min-h-7 text-lg font-semibold",
            feedback?.correct ? "text-success" : phase === "feedback" ? "text-error" : "text-warning",
          )}
        >
          {feedback?.detail ?? (question.kind === "play" ? "Listening for your guitar" : "")}
        </p>
      </div>

      <GuitarFretboard
        openMidi={openMidi}
        fretCount={fb.fretCount}
        preference={fb.accidentalPreference}
        handedness={fb.handedness}
        showNoteNames={false}
        revealAnswerLabels={phase === "feedback"}
        interactive={phase === "running"}
        highlights={highlights}
        onSelect={onFretClick}
      />

      <div className="flex min-h-28 flex-col items-center gap-4">
        {(question.kind === "identify" || question.kind === "challenge-identify") && phase === "running" && (
          <div className="flex flex-wrap justify-center gap-2">
            {question.choices.map((c) => (
              <Button key={c} size="lg" className="min-w-16 text-lg" onClick={() => submitIdentify(c)}>
                {c}
              </Button>
            ))}
          </div>
        )}
        {question.kind === "find-all" && phase === "running" && (
          <Button variant="primary" size="lg" onClick={submitFindAll} disabled={selected.length === 0}>
            Check {selected.length} {selected.length === 1 ? "position" : "positions"}
          </Button>
        )}
        {phase === "running" ? (
          <div className="flex gap-2">
            <Button variant="ghost" onClick={useHint} disabled={usedHint}>
              <HelpCircle />
              Hint
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                const { masteryPositions, revealed } = skipTargets(question);
                settleAnswer(false, "Skipped", masteryPositions, revealed);
              }}
            >
              <SkipForward />
              Skip
            </Button>
          </div>
        ) : (
          <Button variant="primary" size="lg" onClick={continueAfterFeedback} autoFocus>
            {index + 1 >= totalTrials ? "See results" : "Next question"}
          </Button>
        )}
      </div>
    </SessionStage>
  );
}
