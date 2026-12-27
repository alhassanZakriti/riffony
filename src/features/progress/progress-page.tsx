"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Trash2, Trophy } from "lucide-react";
import { axisProps, chartColors, chartTooltipStyle } from "@/components/charts/theme";
import { ScoreChart } from "@/components/dashboard/score-chart";
import { StatRow, StatTile } from "@/components/dashboard/stat-tile";
import { PageHeader } from "@/components/training/page-header";
import { Caps } from "@/components/training/caps";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ProgressBar, Skeleton } from "@/components/ui/controls";
import { SkillIcon } from "@/components/ui/skill-icon";
import { toast } from "@/components/ui/toast";
import { ACHIEVEMENT_BY_ID } from "@/features/gamification/achievements";
import {
  EXERCISE_LABEL,
  bestScore,
  computeStreak,
  dailySeries,
  longestStreak,
  overview,
  skillLevels,
} from "@/features/gamification/stats";
import { TIER_NAMES } from "@/features/gamification/tiers";
import { useHydrated } from "@/hooks/use-hydrated";
import { SKILL_BY_ID } from "@/lib/product/skills";
import { useAppStore } from "@/lib/store";
import { formatDuration, formatMs, formatPercent, round } from "@/lib/utils";
import type { Category, ExerciseId } from "@/types";

const HISTORY_PREVIEW = 15;

export function ProgressPage() {
  const hydrated = useHydrated();
  const sessions = useAppStore((s) => s.sessions);
  const achievements = useAppStore((s) => s.achievements);
  const deleteSession = useAppStore((s) => s.deleteSession);
  const restoreSession = useAppStore((s) => s.restoreSession);
  const [showAll, setShowAll] = useState(false);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const stats = overview(sessions);
  const series = dailySeries(sessions, 30);
  const ranked = skillLevels(sessions)
    .filter((s) => s.value != null)
    .sort((a, b) => b.value! - a.value!);
  const records = (Object.keys(EXERCISE_LABEL) as ExerciseId[])
    .map((exercise) => ({ exercise, score: bestScore(sessions, exercise) }))
    .filter((r) => r.score != null);

  const accuracySeries = sessions
    .filter((s) => s.exercise !== "tempo-guess")
    .slice(-40)
    .map((s, i) => ({ i: i + 1, accuracy: round(s.accuracy * 100, 1), label: EXERCISE_LABEL[s.exercise] }));

  const reactionSeries = sessions
    .filter((s) => s.avgReactionMs != null && s.category !== "tempo")
    .slice(-40)
    .map((s, i) => ({ i: i + 1, ms: Math.round(s.avgReactionMs!), label: EXERCISE_LABEL[s.exercise] }));

  const consistencySeries = sessions
    .filter((s) => s.exercise === "tempo-maintain" && s.stats.intervalCv != null)
    .slice(-30)
    .map((s, i) => ({ i: i + 1, cv: round((s.stats.intervalCv as number) * 100, 2) }));

  const unlockedAchievements = Object.entries(achievements)
    .map(([id, at]) => ({ id, at, def: ACHIEVEMENT_BY_ID[id] }))
    .filter((a) => a.def)
    .sort((a, b) => b.at.localeCompare(a.at));

  const history = [...sessions].reverse();
  const shown = showAll ? history : history.slice(0, HISTORY_PREVIEW);

  if (sessions.length === 0) {
    return (
      <div className="mx-auto max-w-5xl">
        <PageHeader title="Statistics" />
        <Card>
          <CardBody className="py-14 text-center">
            <p className="text-lg font-semibold">Nothing to chart yet</p>
            <p className="mx-auto mt-2 max-w-sm text-base text-muted">
              Finish one session and your scores, timing and history start building here.
            </p>
            <ButtonLink href="/fingers" variant="primary" size="lg" className="mt-6">
              Try a finger session
            </ButtonLink>
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Statistics" />

      <StatRow>
        <StatTile label="Sessions" value={stats.sessions} />
        <StatTile label="Time trained" value={formatDuration(stats.totalMs)} />
        <StatTile
          label="Current streak"
          value={plural(computeStreak(sessions), "day")}
          hint={`Longest: ${plural(longestStreak(sessions), "day")}`}
        />
        <StatTile
          label="Accuracy"
          value={formatPercent(stats.accuracy)}
          hint={stats.avgReactionMs != null ? `Average reaction ${formatMs(stats.avgReactionMs)}` : undefined}
        />
      </StatRow>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader title={<Caps>Scores</Caps>} description="Average for each day you trained, last 30 days." />
          <CardBody>
            <ScoreChart data={series} />
          </CardBody>
        </Card>

        <Card className="min-w-0">
          <CardHeader title={<Caps>Practice time</Caps>} description="Minutes a day, last 30 days." />
          <CardBody>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series} margin={{ left: -8, right: 8 }}>
                  <CartesianGrid stroke={chartColors.grid} vertical={false} />
                  <XAxis dataKey="label" {...axisProps} minTickGap={28} />
                  <YAxis {...axisProps} width={36} allowDecimals={false} />
                  <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: "var(--elevated)" }} />
                  <Bar dataKey="minutes" name="Minutes" fill={chartColors.accent} radius={[3, 3, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>

        <TrendCard title="Accuracy" description="Percent correct, session by session." data={accuracySeries} dataKey="accuracy" unit="%" domain={[0, 100]} />
        <TrendCard title="Reaction time" description="Milliseconds. Lower is faster." data={reactionSeries} dataKey="ms" unit=" ms" />
        <TrendCard title="Tempo steadiness" description="How much your beats vary. Lower is steadier." data={consistencySeries} dataKey="cv" unit="%" />

        {ranked.length > 0 && (
          <Card className="min-w-0 self-start">
            <CardHeader title={<Caps>Strongest to weakest</Caps>} description="From your last ten sessions of each exercise." />
            <CardBody>
              <ul className="space-y-4">
                {ranked.map((s) => (
                  <li key={s.id} className={skillOf(s.exercise).className}>
                    <div className="mb-1.5 flex justify-between text-sm">
                      <span>{s.label}</span>
                      <span className="font-semibold tabular">{Math.round(s.value! * 100)}</span>
                    </div>
                    <ProgressBar value={s.value!} label={s.label} tone="skill" />
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        )}

        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader title={<Caps>Best scores</Caps>} />
            <CardBody className="py-3 sm:py-3">
              <dl className="divide-y divide-line">
                {records.map((r) => (
                  <div key={r.exercise} className="flex items-center gap-3 py-3">
                    <SkillIcon skill={skillOf(r.exercise)} size="sm" />
                    <dt className="min-w-0 flex-1 text-sm text-muted">{EXERCISE_LABEL[r.exercise]}</dt>
                    <dd className="text-lg font-semibold tabular">{r.score}</dd>
                  </div>
                ))}
              </dl>
            </CardBody>
          </Card>

          <Card id="achievements" className="scroll-mt-6">
            <CardHeader
              title={<Caps>Achievements</Caps>}
              description={unlockedAchievements.length ? `${unlockedAchievements.length} earned` : undefined}
            />
            <CardBody>
              {unlockedAchievements.length === 0 ? (
                <p className="text-sm text-muted">Your first one is close. Keep training.</p>
              ) : (
                <ul className="space-y-4">
                  {unlockedAchievements.map((a) => (
                    <li key={a.id} className="flex items-start gap-3 text-sm">
                      <Trophy className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{a.def.title}</p>
                        <p className="text-muted">{a.def.description}</p>
                      </div>
                      <span className="text-muted tabular">+{a.def.xp} XP</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      <Card className="mt-4">
        <CardHeader title={<Caps>Every session</Caps>} />
        <CardBody className="pt-2 sm:pt-2">
          <ul className="divide-y divide-line">
            {shown.map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-3">
                <SkillIcon skill={SKILL_BY_ID[s.category]} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{EXERCISE_LABEL[s.exercise]}</div>
                  <div className="truncate text-sm text-muted">
                    {new Date(s.startedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                    {s.exercise === "tempo-test" ? (
                      `, ${formatMs(s.avgReactionMs)} from the beat`
                    ) : (
                      <span className="hidden sm:inline">, {TIER_NAMES[s.tier]}</span>
                    )}
                  </div>
                </div>
                <span className="text-lg font-semibold tabular">{s.score}</span>
                <Button
                  size="icon"
                  className="size-11"
                  variant="ghost"
                  aria-label={`Delete ${EXERCISE_LABEL[s.exercise]} session`}
                  onClick={() => {
                    const removed = deleteSession(s.id);
                    if (!removed) return;
                    toast("Session deleted", {
                      label: "Undo",
                      onClick: () => restoreSession(removed),
                    });
                  }}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
          {history.length > shown.length && (
            <Button className="mt-4 w-full" onClick={() => setShowAll(true)}>
              Show all {history.length} sessions
            </Button>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

/** Exercise ids start with the skill they belong to. */
const skillOf = (exercise: ExerciseId) => SKILL_BY_ID[exercise.split("-")[0] as Category];

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function TrendCard({
  title,
  description,
  data,
  dataKey,
  unit,
  domain,
}: {
  title: string;
  description: string;
  data: { i: number }[];
  dataKey: string;
  unit: string;
  domain?: [number, number];
}) {
  return (
    <Card className="min-w-0">
      <CardHeader title={<Caps>{title}</Caps>} description={description} />
      <CardBody>
        <div className="h-52">
          {data.length < 2 ? (
            <p className="flex h-full items-center justify-center text-center text-sm text-muted">
              Appears after two sessions that measure this.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ left: 0, right: 8 }}>
                <CartesianGrid stroke={chartColors.grid} vertical={false} />
                <XAxis dataKey="i" {...axisProps} minTickGap={28} />
                <YAxis domain={domain} {...axisProps} width={44} unit={unit === "%" ? "%" : undefined} />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  formatter={(v) => [`${v}${unit}`, title]}
                  labelFormatter={(i) => `Session ${i}`}
                />
                <Line type="linear" dataKey={dataKey} stroke={chartColors.accent} strokeWidth={2} dot={{ r: 2.5, strokeWidth: 0, fill: chartColors.accent }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
