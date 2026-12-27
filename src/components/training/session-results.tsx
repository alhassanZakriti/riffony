"use client";

import type { ReactNode } from "react";
import { RotateCcw, Trophy } from "lucide-react";
import { CountUp } from "@/components/motion/count-up";
import { Strings } from "@/components/motion/strings";
import { Button, ButtonLink } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/controls";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EXERCISE_LABEL } from "@/features/gamification/stats";
import { TIER_NAMES } from "@/features/gamification/tiers";
import { SKILL_BY_ID } from "@/lib/product/skills";
import type { RecordOutcome } from "@/lib/store";
import { cn, formatMs, formatPercent, round } from "@/lib/utils";
import { Caps } from "./caps";
import { SkillLight } from "./skill-visual";

function comparison(score: number, previousBest: number | null | undefined) {
  if (previousBest == null) return "Your first score at this exercise. This is the one to beat.";
  const delta = round(score - previousBest, 1);
  if (delta > 0) return `New personal best, ${delta} above your last.`;
  if (delta === 0) return "Level with your personal best.";
  return `${Math.abs(delta)} below your best of ${previousBest}.`;
}

export function SessionResults({
  outcome,
  onRetry,
  dashboardHref = "/app",
  children,
}: {
  outcome: RecordOutcome;
  onRetry: () => void;
  dashboardHref?: string;
  /** Exercise-specific detail, shown under the breakdown. */
  children?: ReactNode;
}) {
  const { record, newAchievements, levelBefore, levelAfter } = outcome;
  const isTempo = record.category === "tempo";
  const metrics = [
    { label: "Accuracy", value: formatPercent(record.accuracy) },
    { label: isTempo ? "Average offset" : "Average reaction", value: formatMs(record.avgReactionMs), ms: record.avgReactionMs },
    { label: isTempo ? "Closest hit" : "Fastest reaction", value: formatMs(record.bestReactionMs), ms: record.bestReactionMs },
    { label: "Errors", value: String(record.errors) },
  ].filter((m) => m.ms !== null);

  const best = record.previousBest != null && record.score > record.previousBest;

  return (
    <div className={cn(SKILL_BY_ID[record.category].className, "mx-auto max-w-2xl space-y-4 py-4 sm:py-8")}>
      <header className="relative overflow-hidden rounded-2xl bg-surface p-6 ring-1 ring-inset ring-line sm:p-8">
        <SkillLight />
        {/* The better the score, the harder the strings ring. */}
        <Strings
          strength={best ? 1 : record.score / 130}
          delay={350}
          className="absolute inset-x-0 bottom-0 text-skill [mask-image:linear-gradient(to_right,transparent_35%,black)]"
        />
        <div className="relative">
          <h1 className="text-lg font-semibold">
            {EXERCISE_LABEL[record.exercise]}, {TIER_NAMES[record.tier]}
          </h1>
          <p className="mt-4 flex items-baseline gap-3">
            <span className="score-in font-display text-6xl font-bold text-skill tabular"><CountUp value={record.score} /></span>
            <span className="text-lg text-muted">out of 100</span>
          </p>
          <p className="mt-2 text-lg text-muted" role="status">
            {record.perfect && "Perfect run. "}
            {comparison(record.score, record.previousBest)}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="primary" size="lg" onClick={onRetry}>
              <RotateCcw />
              Go again
            </Button>
            <ButtonLink href="/app" variant="secondary" size="lg">
              Done
            </ButtonLink>
          </div>
        </div>
      </header>

      <dl className="rise grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line ring-1 ring-line sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none">
        {metrics.map((m) => (
          <div key={m.label} className="bg-surface p-4 max-sm:last:odd:col-span-2">
            <dt className="text-sm text-muted">{m.label}</dt>
            <dd className="mt-0.5 font-display text-xl font-bold tabular">{m.value}</dd>
          </div>
        ))}
      </dl>

      <Card>
        <CardHeader title={<Caps>How your score adds up</Caps>} />
        <CardBody className="space-y-5">
          {record.breakdown.map((c, i) => (
            <div key={c.id} style={{ ["--i" as string]: i }}>
              <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium">{c.label}</span>
                <span className="tabular font-semibold">{Math.round(c.value * 100)}</span>
              </div>
              <ProgressBar value={c.value} label={c.label} tone="skill" />
              <p className="mt-1.5 text-sm text-muted">{c.detail}</p>
            </div>
          ))}
        </CardBody>
      </Card>

      {children}

      <Card>
        <CardHeader
          title={<Caps>XP earned</Caps>}
          action={<span className="text-lg font-semibold text-accent tabular">+{record.xp}</span>}
        />
        <CardBody className="space-y-4">
          <ul className="space-y-1.5 text-sm text-muted">
            {record.xpBreakdown.map((x) => (
              <li key={x.label} className="flex justify-between">
                <span>{x.label}</span>
                <span className="tabular">+{x.amount}</span>
              </li>
            ))}
          </ul>
          {levelAfter > levelBefore && (
            <p className="flex items-center gap-2 text-base font-semibold">
              <Trophy className="size-5 text-warning" aria-hidden />
              You reached level {levelAfter}.
            </p>
          )}
          {newAchievements.map((a) => (
            <div key={a.id} className="flex items-start gap-3">
              <Trophy className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold">{a.title}</p>
                <p className="text-muted">{a.description}</p>
              </div>
              <span className="text-sm text-accent tabular">+{a.xp}</span>
            </div>
          ))}
        </CardBody>
      </Card>

      <ButtonLink href={dashboardHref} variant="ghost" className="-ml-4">
        Try a different exercise
      </ButtonLink>
    </div>
  );
}
