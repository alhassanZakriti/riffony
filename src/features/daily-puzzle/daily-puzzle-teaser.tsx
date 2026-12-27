"use client";

import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { useHydrated } from "@/hooks/use-hydrated";
import { useAppStore } from "@/lib/store";
import { formatCountdown, msUntilNextPuzzle, puzzleDayKey } from "./date";
import { puzzleStreak } from "./streak";
import type { PublicPuzzle } from "./types";

export function DailyPuzzleTeaser() {
  const hydrated = useHydrated();
  const attempts = useAppStore((s) => s.dailyPuzzleAttempts);
  const [puzzle, setPuzzle] = useState<PublicPuzzle | null>(null);
  const [today, setToday] = useState<string | null>(null);
  const [countdown, setCountdown] = useState("--:--:--");
  const done = hydrated && today ? attempts[today] : undefined;
  const streak = hydrated ? puzzleStreak(attempts) : 0;

  useEffect(() => {
    setToday(puzzleDayKey());
    setCountdown(formatCountdown(msUntilNextPuzzle()));
    const id = window.setInterval(() => setCountdown(formatCountdown(msUntilNextPuzzle())), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!today) return;
    let cancelled = false;
    void fetch(`/api/daily-puzzle?date=${today}`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && data.puzzle) setPuzzle(data.puzzle as PublicPuzzle);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [today]);

  return (
    <div className="reveal grid gap-8 rounded-2xl border border-line bg-surface p-5 sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-16">
      <div>
        <h2 className="heading-caps text-3xl sm:text-4xl">Daily puzzle</h2>
        <p className="mt-4 max-w-lg text-lg text-muted">
          One puzzle a day, the same for everyone. It takes about a minute and you don’t need an account.
        </p>
        <p className="mt-6 text-sm text-muted">Next puzzle in</p>
        <p className="font-display text-4xl font-bold text-accent tabular sm:text-5xl">{countdown}</p>
      </div>
      <div className="rounded-xl border border-line bg-bg p-5 sm:p-6">
        <p className="text-sm text-muted">{done ? "Today, you’ve finished" : "Today"}</p>
        <p className="mt-1 min-h-9 font-display text-2xl font-semibold">{puzzle?.title ?? "The daily puzzle"}</p>
        <p className="mt-1 min-h-6 text-base text-muted">
          {done ? `You scored ${Math.round(done.score)} out of 100.` : puzzle?.description}
          {streak > 1 && ` You’re on a ${streak}-day streak.`}
        </p>
        <ButtonLink href="/daily-puzzle" variant="primary" size="lg" className="mt-5 w-full">
          {done ? "See your result" : "Play today’s puzzle"}
        </ButtonLink>
      </div>
    </div>
  );
}
