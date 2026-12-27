"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronRight, Share2, Volume2 } from "lucide-react";
import { GuitarFretboard } from "@/features/fretboard/components/guitar-fretboard";
import { TUNINGS } from "@/features/fretboard/engine/tuning";
import { Button, ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { SkillIcon } from "@/components/ui/skill-icon";
import { CountUp } from "@/components/motion/count-up";
import { SkillLight, SkillVisual } from "@/components/training/skill-visual";
import { toast } from "@/components/ui/toast";
import { resumeAudio } from "@/lib/audio/context";
import { LookaheadScheduler } from "@/lib/audio/scheduler";
import { playClick, playFeedback, playTone } from "@/lib/audio/sounds";
import { useHydrated } from "@/hooks/use-hydrated";
import { useAppStore } from "@/lib/store";
import { BILLING } from "@/lib/product/billing";
import { SKILL_BY_ID } from "@/lib/product/skills";
import type { Category } from "@/types";
import { cn } from "@/lib/utils";
import {
  formatCountdown,
  formatPuzzleDate,
  msUntilNextPuzzle,
  puzzleDayKey,
  recentPuzzleDates,
} from "./date";
import { puzzleStreak } from "./streak";
import {
  DIFFICULTY_LABEL,
  PUZZLE_KIND_LABEL,
  type PuzzleAnswer,
  type PuzzleResult,
  type PublicPuzzle,
} from "./types";

/** Which skill's color a puzzle wears. */
const PUZZLE_SKILL: Record<PublicPuzzle["kind"], Category> = {
  "tempo-challenge": "tempo",
  "rhythm-recognition": "tempo",
  "fretboard-challenge": "fretboard",
  "note-recognition": "notes",
  "ear-training": "notes",
  "musical-memory": "notes",
};

type Phase = "loading" | "intro" | "playing" | "result" | "error";

export function PuzzlePlayer({ initialDate }: { initialDate?: string }) {
  const hydrated = useHydrated();
  const attempts = useAppStore((s) => s.dailyPuzzleAttempts);
  const recordDailyPuzzle = useAppStore((s) => s.recordDailyPuzzle);
  const hasProfile = useAppStore((s) => Boolean(s.progressOwnerId || s.localProfileCreatedAt || s.settings.displayName));
  const volume = useAppStore((s) => s.settings.masterVolume);

  const [today, setToday] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(initialDate ?? null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [puzzle, setPuzzle] = useState<PublicPuzzle | null>(null);
  const [result, setResult] = useState<PuzzleResult | null>(null);
  const [memoryRevealed, setMemoryRevealed] = useState(true);
  const [countdown, setCountdown] = useState("--:--:--");
  const [archive, setArchive] = useState<
    { date: string; kind: PublicPuzzle["kind"]; difficulty: PublicPuzzle["difficulty"]; title: string }[]
  >([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const scheduler = useRef(new LookaheadScheduler());
  const startedAt = useRef(0);

  const stored = hydrated && date ? attempts[date] : undefined;
  const streak = hydrated ? puzzleStreak(attempts) : 0;

  const load = useCallback(async (d: string) => {
    setPhase("loading");
    setError(null);
    setResult(null);
    setPuzzle(null);
    try {
      const res = await fetch(`/api/daily-puzzle?date=${d}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load puzzle");
      setPuzzle(data.puzzle as PublicPuzzle);
      const existing = useAppStore.getState().dailyPuzzleAttempts[d];
      if (existing) {
        setResult({
          date: existing.date,
          kind: existing.kind,
          correct: existing.correct,
          score: existing.score,
          rating: existing.rating,
          explanation: existing.explanation,
          correctLabel: existing.correctLabel,
          submittedLabel: existing.submittedLabel,
        });
        setPhase("result");
      } else {
        setPhase("intro");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
      setPhase("error");
    }
  }, []);

  useEffect(() => {
    const t = puzzleDayKey();
    setToday(t);
    setDate((prev) => {
      if (initialDate && initialDate <= t) return initialDate;
      return prev && prev <= t ? prev : t;
    });
    setCountdown(formatCountdown(msUntilNextPuzzle()));
    const id = window.setInterval(() => setCountdown(formatCountdown(msUntilNextPuzzle())), 1000);
    void fetch("/api/daily-puzzle?meta=archive")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.archive)) setArchive(data.archive);
      })
      .catch(() => {});
    return () => {
      clearInterval(id);
      scheduler.current.stop();
    };
  }, [initialDate]);

  useEffect(() => {
    if (!date) return;
    void load(date);
  }, [date, load]);

  const begin = () => {
    startedAt.current = performance.now();
    setPhase("playing");
    if (puzzle?.content.kind === "musical-memory") {
      setMemoryRevealed(true);
      window.setTimeout(() => setMemoryRevealed(false), 2800);
    }
  };

  const playStimulus = async () => {
    if (!puzzle) return;
    const ctx = await resumeAudio();
    const c = puzzle.content;
    if (c.kind === "note-recognition" || c.kind === "ear-training") {
      if (c.kind === "note-recognition") {
        playTone(c.midi, ctx.currentTime + 0.05, 0.7, volume * 0.55);
      } else {
        playTone(c.midiA, ctx.currentTime + 0.05, 0.45, volume * 0.55);
        playTone(c.midiB, ctx.currentTime + 0.7, 0.45, volume * 0.55);
      }
      return;
    }
    if (c.kind === "tempo-challenge") {
      const interval = 60 / c.playBpm;
      const events = Array.from({ length: c.clickCount }, (_, i) => ({
        time: ctx.currentTime + 0.08 + i * interval,
        play: (t: number) => playClick(t, { accent: i === 0, volume: volume * 0.7, sound: "click" }),
      }));
      scheduler.current.stop();
      scheduler.current.start(events);
      return;
    }
    if (c.kind === "rhythm-recognition") {
      let t = ctx.currentTime + 0.08;
      const quarter = 0.45;
      const timed: { time: number; play: (when: number) => ReturnType<typeof playClick> | undefined }[] = [];
      for (const b of c.playBeats) {
        if (b > 0) {
          const at = t;
          timed.push({
            time: at,
            play: (when) => playClick(when, { accent: false, volume: volume * 0.65, sound: "woodblock" }),
          });
        }
        t += (b > 0 ? b : 1) * quarter;
      }
      scheduler.current.stop();
      scheduler.current.start(timed);
    }
  };

  const submit = async (answer: PuzzleAnswer) => {
    if (!puzzle || !date || stored || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/daily-puzzle/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, answer }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Submit failed");
      const graded = data.result as PuzzleResult;
      setResult(graded);
      recordDailyPuzzle({
        date: graded.date,
        kind: graded.kind,
        score: graded.score,
        correct: graded.correct,
        rating: graded.rating,
        explanation: graded.explanation,
        correctLabel: graded.correctLabel,
        submittedLabel: graded.submittedLabel,
      });
      playFeedback(graded.score >= 80 ? "success" : "error", volume * 0.5);
      setPhase("result");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Submit failed");
    } finally {
      setSubmitting(false);
    }
  };

  const share = async () => {
    if (!result) return;
    const text = `RIFFONY daily puzzle, ${formatPuzzleDate(result.date)}\n${PUZZLE_KIND_LABEL[result.kind]}: ${result.score}/100`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "RIFFONY Daily Puzzle", text });
      } else {
        await navigator.clipboard.writeText(text);
        toast("Result copied");
      }
    } catch {
      /* user cancelled */
    }
  };

  const relatedHref = useMemo(() => {
    if (!puzzle) return "/app";
    switch (puzzle.kind) {
      case "tempo-challenge":
      case "rhythm-recognition":
        return "/tempo";
      case "fretboard-challenge":
        return "/fretboard";
      case "note-recognition":
      case "ear-training":
      case "musical-memory":
        return "/notes";
    }
  }, [puzzle]);

  const isToday = date != null && date === today;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className={!date || !today || isToday ? "heading-caps text-3xl sm:text-4xl" : "font-display text-2xl font-bold sm:text-3xl"}>
            {!date || !today || isToday ? "Daily music puzzle for guitar players" : formatPuzzleDate(date)}
          </h1>
          <p className="mt-2 text-base text-muted">
            {streak > 1 && `You’re on a ${streak}-day streak. `}One puzzle a day, the same for everyone. The next one arrives in{" "}
            <span className="tabular">{countdown}</span>.
          </p>
        </div>
        {date && today && !isToday && <Button onClick={() => setDate(today)}>Back to today</Button>}
      </div>

      {(phase === "loading" || !date) && phase !== "error" && <Skeleton className="h-96 rounded-2xl sm:h-100" />}

      {phase === "error" && (
        <div className="rounded-2xl bg-surface p-6 ring-1 ring-inset ring-line sm:p-8" role="alert">
          <p className="text-lg font-semibold">The puzzle didn’t load</p>
          <p className="mt-1 text-base text-muted">Check your connection and try again.</p>
          <Button className="mt-5" onClick={() => date && void load(date)}>
            Try again
          </Button>
        </div>
      )}

      {puzzle && (phase === "intro" || phase === "playing") && (
        <div
          className={cn(
            SKILL_BY_ID[PUZZLE_SKILL[puzzle.kind]].className,
            "relative overflow-hidden rounded-2xl bg-surface p-6 ring-1 ring-inset ring-line sm:p-8",
          )}
        >
          {phase === "intro" && <SkillLight />}
          {phase === "intro" ? (
            <div className="relative">
              <SkillVisual skill={PUZZLE_SKILL[puzzle.kind]} className="mb-6 max-w-52" />
              <h2 className="font-display text-2xl font-semibold">{puzzle.title}</h2>
              <p className="mt-2 text-lg">{puzzle.description}</p>
              <p className="mt-2 text-base text-muted">
                {DIFFICULTY_LABEL[puzzle.difficulty]}, about {puzzle.estimatedSeconds} seconds. You get one try.
              </p>
              <Button variant="primary" size="lg" className="mt-6" onClick={begin}>
                Start
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              <h2 className="font-display text-2xl font-semibold text-balance">{puzzle.prompt}</h2>
              <fieldset disabled={submitting} className="min-w-0">
                <legend className="sr-only">Your answer</legend>
                <PuzzleBody
                  puzzle={puzzle}
                  memoryRevealed={memoryRevealed}
                  onPlay={() => void playStimulus()}
                  onAnswer={(a) => void submit(a)}
                />
              </fieldset>
              {error && (
                <p role="alert" className="rounded-lg bg-error/12 px-4 py-3 ring-1 ring-inset ring-error/30 text-sm text-error">
                  Your answer wasn’t sent. Check your connection and choose it again.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {phase === "result" && result && (
        <div
          className={cn(
            SKILL_BY_ID[PUZZLE_SKILL[result.kind]].className,
            "relative overflow-hidden rounded-2xl bg-surface p-6 ring-1 ring-inset ring-line sm:p-8",
          )}
        >
          <SkillLight />
          <div role="status" className="relative">
            <div className="score-in font-display text-6xl font-bold text-skill tabular"><CountUp value={result.score} /></div>
            <p className="mt-1 text-base text-muted">out of 100</p>
            <h2 className="mt-5 font-display text-2xl font-semibold">
              {result.correct ? "You got it" : `It was ${result.correctLabel}`}
            </h2>
            <p className="mt-2 text-base text-muted">
              {!result.correct && `You answered ${result.submittedLabel}. `}
              {result.explanation}
            </p>
          </div>
          <div className="relative mt-6 flex flex-wrap gap-2">
            <ButtonLink href={relatedHref} variant="primary">
              Train this skill
            </ButtonLink>
            <Button onClick={() => void share()}>
              <Share2 />
              Share result
            </Button>
          </div>
          {!hasProfile && (
            <p className="relative mt-5 text-sm text-muted">
              <Link href={BILLING.earlyAccess.href} className="font-medium text-accent underline-offset-4 hover:underline">
                Create a free account
              </Link>{" "}
              to keep your streak.
            </p>
          )}
        </div>
      )}

      {/* Room for the list below, so what follows doesn't jump when it arrives. */}
      {!today && <div className="mt-12 h-[68rem]" aria-hidden />}
      {today && (
        <section className="mt-12" aria-labelledby="earlier">
          <h2 id="earlier" className="heading-caps text-lg">
            Earlier puzzles
          </h2>
          <p className="mt-1 text-sm text-muted">Good for practice. Only today’s earns XP.</p>
          <ul className="mt-4 overflow-hidden rounded-xl bg-surface ring-1 ring-line">
            {(archive.length
              ? archive
              : recentPuzzleDates(14, today).map((d) => ({ date: d, title: "Daily puzzle", kind: undefined }))
            )
              .filter((row) => row.date !== today)
              .map((row) => (
                <li key={row.date} className="border-b border-line last:border-0">
                  <button
                    type="button"
                    aria-current={date === row.date || undefined}
                    onClick={() => {
                      setDate(row.date);
                      window.scrollTo({ top: 0 });
                    }}
                    className={cn(
                      "flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-elevated focus-visible:-outline-offset-2! sm:px-6",
                      date === row.date && "bg-elevated",
                    )}
                  >
                    {row.kind && <SkillIcon skill={SKILL_BY_ID[PUZZLE_SKILL[row.kind]]} size="sm" />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base font-semibold">{row.title}</span>
                      <span className="block text-sm text-muted">{formatPuzzleDate(row.date)}</span>
                    </span>
                    {attempts[row.date] ? (
                      <span className="flex items-center gap-1.5 text-sm text-success">
                        <Check className="size-4" aria-hidden />
                        Done
                      </span>
                    ) : (
                      <ChevronRight className="size-5 shrink-0 text-subtle" aria-hidden />
                    )}
                  </button>
                </li>
              ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function PuzzleBody({
  puzzle,
  memoryRevealed,
  onPlay,
  onAnswer,
}: {
  puzzle: PublicPuzzle;
  memoryRevealed: boolean;
  onPlay: () => void;
  onAnswer: (a: PuzzleAnswer) => void;
}) {
  const c = puzzle.content;

  if (c.kind === "note-recognition") {
    return (
      <div className="space-y-4">
        <Button variant="primary" size="lg" onClick={onPlay}>
          <Volume2 />
          Play the note
        </Button>
        <ChoiceGrid
          choices={c.choices}
          onPick={(choice) => onAnswer({ kind: "note-recognition", choice })}
        />
      </div>
    );
  }

  if (c.kind === "rhythm-recognition") {
    return (
      <div className="space-y-4">
        <Button variant="primary" size="lg" onClick={onPlay}>
          <Volume2 /> Play the rhythm
        </Button>
        <ChoiceGrid
          choices={c.choices.map((x) => x.label)}
          onPick={(label) => {
            const hit = c.choices.find((x) => x.label === label);
            if (hit) onAnswer({ kind: "rhythm-recognition", choiceId: hit.id });
          }}
        />
      </div>
    );
  }

  if (c.kind === "tempo-challenge") {
    return (
      <div className="space-y-4">
        <Button variant="primary" size="lg" onClick={onPlay}>
          <Volume2 /> Play the clicks
        </Button>
        <p className="text-sm text-muted">The clicks stop by themselves.</p>
        <ChoiceGrid
          choices={c.bpmChoices.map((n) => `${n} BPM`)}
          onPick={(label) => onAnswer({ kind: "tempo-challenge", bpm: Number(label.replace(" BPM", "")) })}
        />
      </div>
    );
  }

  if (c.kind === "fretboard-challenge") {
    return (
      <div className="space-y-4">
        <GuitarFretboard
          openMidi={TUNINGS.standard.openMidi}
          fretCount={12}
          preference="sharps"
          showNoteNames={false}
          revealAnswerLabels={false}
          interactive={false}
          highlights={{ [`${c.string}-${c.fret}`]: "prompt" }}
        />
        <ChoiceGrid
          choices={c.choices}
          onPick={(choice) => onAnswer({ kind: "fretboard-challenge", choice })}
        />
      </div>
    );
  }

  if (c.kind === "musical-memory") {
    return (
      <div className="space-y-4">
        <div className="flex min-h-24 items-center justify-center rounded-lg bg-bg px-4 py-6 text-center ring-1 ring-inset ring-line">
          {memoryRevealed ? (
            <div className="font-display text-3xl font-semibold whitespace-pre-wrap">
              {c.sequenceLabels.join("  ")}
            </div>
          ) : (
            <div className="text-base text-muted">Now pick the one you saw.</div>
          )}
        </div>
        <div className="grid gap-2">
          {c.choices.map((seq, i) => (
            <Button
              key={seq.join("-")}
              variant="secondary"
              size="lg"
              className="whitespace-pre ring-1 ring-inset ring-line"
              disabled={memoryRevealed}
              onClick={() => onAnswer({ kind: "musical-memory", choiceIndex: i })}
            >
              {seq.join("  ")}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  // ear-training
  return (
    <div className="space-y-4">
      <Button variant="primary" size="lg" onClick={onPlay}>
        <Volume2 /> Play both notes
      </Button>
      <ChoiceGrid
        choices={[...c.choices]}
        onPick={(choice) => onAnswer({ kind: "ear-training", choice: choice as "Same" | "Different" })}
      />
    </div>
  );
}

function ChoiceGrid({ choices, onPick }: { choices: string[]; onPick: (c: string) => void }) {
  return (
    <div className="grid gap-2 grid-cols-2">
      {choices.map((c) => (
        <Button key={c} variant="secondary" size="lg" className="h-auto min-h-14 whitespace-normal py-3 ring-1 ring-inset ring-line" onClick={() => onPick(c)}>
          {c}
        </Button>
      ))}
    </div>
  );
}
