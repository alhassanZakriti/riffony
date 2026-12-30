"use client";

import { ChevronRight, Flame, Play } from "lucide-react";
import { ScoreChart } from "@/components/dashboard/score-chart";
import { CountUp } from "@/components/motion/count-up";
import { LitLink } from "@/components/motion/lit-link";
import { Caps } from "@/components/training/caps";
import { SkillLight, SkillVisual } from "@/components/training/skill-visual";
import { ButtonLink } from "@/components/ui/button";
import { ProgressBar, Skeleton } from "@/components/ui/controls";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { SkillIcon } from "@/components/ui/skill-icon";
import {
  EXERCISE_HREF,
  EXERCISE_LABEL,
  computeStreak,
  dailySeries,
  recommendNext,
  todayMinutes,
} from "@/features/gamification/stats";
import { unfinishedSong } from "@/features/songs/stars";
import { Stars } from "@/features/songs/star-card";
import { puzzleDayKey } from "@/features/daily-puzzle/date";
import { useHydrated } from "@/hooks/use-hydrated";
import { SKILL_BY_ID, SKILLS_META } from "@/lib/product/skills";
import { useAppStore } from "@/lib/store";
import { cn, mean } from "@/lib/utils";
import type { Category, ExerciseId, SessionRecord } from "@/types";

/** Exercise ids start with the skill they belong to. */
const sessionSkill = (exercise: ExerciseId) => exercise.split("-")[0] as Category;

export function DashboardView() {
  const hydrated = useHydrated();
  const sessions = useAppStore((s) => s.sessions);
  const settings = useAppStore((s) => s.settings);
  const dailyPuzzleAttempts = useAppStore((s) => s.dailyPuzzleAttempts);
  const songStars = useAppStore((s) => s.songStars);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-52" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  const isNew = sessions.length === 0;
  const name = settings.displayName.trim();
  const rec = recommendNext(sessions);
  const skill = SKILL_BY_ID[sessionSkill(rec.exercise)];
  const recent = [...sessions].reverse().slice(0, 5);
  const song = unfinishedSong(songStars);
  const puzzleDone = dailyPuzzleAttempts[puzzleDayKey()];

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <h1 className="rise font-display pb-2 text-2xl font-bold sm:text-3xl">
        {isNew ? "Welcome" : "Welcome back"}
        {name && `, ${name}`}
      </h1>

      <section
        aria-labelledby="next-heading"
        style={{ ["--i" as string]: 1 }}
        className={cn(skill.className, "rise @container relative overflow-hidden rounded-2xl bg-surface ring-1 ring-inset ring-line")}
      >
        <SkillLight />
        <div className="relative grid gap-6 p-6 sm:p-8 @2xl:grid-cols-[1fr_18rem] @2xl:items-center @2xl:gap-10">
          <SkillVisual skill={skill.id} className="max-w-52 @2xl:order-last @2xl:max-w-none" />
          <div>
            <h2 id="next-heading" className="heading-caps text-base text-skill">
              {isNew ? "Start here" : "Train this next"}
            </h2>
            <p className="mt-2 font-display text-3xl font-bold sm:text-4xl">{EXERCISE_LABEL[rec.exercise]}</p>
            <p className="mt-3 max-w-md text-base text-muted">{rec.reason}</p>
            <ButtonLink href={EXERCISE_HREF[rec.exercise]} variant="primary" size="lg" className="mt-6">
              <Play />
              Start training
            </ButtonLink>
          </div>
        </div>
      </section>

      {song && (
        <LitLink
          href={`/songs?song=${encodeURIComponent(song.id)}`}
          className="flex items-center gap-4 rounded-xl bg-surface p-5 ring-1 ring-inset ring-line transition-colors hover:bg-elevated"
        >
          <span className="min-w-0 flex-1">
            <span className="heading-caps block truncate text-base">{song.title}</span>
            <span className="mt-1 block text-sm text-muted">Play it at {song.next * 100}% speed for your next star.</span>
          </span>
          <Stars earned={song.done.length} className="shrink-0 text-xl" />
          <ChevronRight className="size-5 shrink-0 text-subtle" aria-hidden />
        </LitLink>
      )}

      <Today
        sessions={sessions}
        goal={settings.dailyGoalMinutes}
        puzzle={puzzleDone ? `Done, ${Math.round(puzzleDone.score)} out of 100` : "Ready to play"}
      />

      <section aria-labelledby="skills-heading" className="rise py-4" style={{ ["--i" as string]: 3 }}>
        <h2 id="skills-heading" className="heading-caps mb-3 text-lg">
          Your skills
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-6 xl:grid-cols-5">
          {SKILLS_META.map((skill) => (
            <SkillTile key={skill.id} id={skill.id} sessions={sessions} />
          ))}
        </ul>
      </section>

      <LitLink
        href="/neck-run"
        className="group flex items-center gap-4 overflow-hidden rounded-xl bg-surface pr-5 ring-1 ring-inset ring-line transition-colors hover:bg-elevated"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a small, already optimised still */}
        <img
          src="/models/neck-run/poster.webp"
          alt=""
          width={1280}
          height={560}
          loading="lazy"
          className="h-28 w-32 shrink-0 object-cover transition-transform duration-700 ease-[var(--settle)] group-hover:scale-105 motion-reduce:transform-none sm:w-64"
        />
        <span className="min-w-0 flex-1 py-4">
          <span className="heading-caps block text-base">Neck Run</span>
          <span className="mt-1 block text-sm text-muted">Fly the fretboard in 3D and find each note in time.</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-subtle" aria-hidden />
      </LitLink>

      {!isNew && (
        <div className="reveal grid gap-4 xl:grid-cols-[1.4fr_1fr]">
          <Card className="min-w-0">
            <CardHeader title={<Caps>Last 30 days</Caps>} description="Average score on each day you trained." />
            <CardBody>
              <ScoreChart data={dailySeries(sessions, 30)} />
            </CardBody>
          </Card>

          <Card className="min-w-0">
            <CardHeader
              title={<Caps>Recent sessions</Caps>}
              action={
                <ButtonLink href="/progress" variant="ghost" size="sm" className="-mt-1 -mr-3">
                  See all
                </ButtonLink>
              }
            />
            <CardBody className="pt-2">
              <ul className="divide-y divide-line">
                {recent.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 py-3 text-sm">
                    <SkillIcon skill={SKILL_BY_ID[s.category]} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{EXERCISE_LABEL[s.exercise]}</div>
                      <div className="text-xs text-muted">
                        {new Date(s.startedAt).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                    <span className="font-display text-lg font-bold tabular">{s.score}</span>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}

function Today({ sessions, goal, puzzle }: { sessions: SessionRecord[]; goal: number; puzzle: string }) {
  const minutes = todayMinutes(sessions);
  const streak = computeStreak(sessions);
  const reached = minutes >= goal;
  const week = dailySeries(sessions, 7);

  return (
    <section aria-label="Today" className="rise @container" style={{ ["--i" as string]: 2 }}>
      <div className="grid gap-3 @2xl:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="heading-caps text-base whitespace-nowrap">Daily goal</h2>
            <span className="shrink-0 text-sm whitespace-nowrap text-muted tabular">
              {Math.floor(minutes)} of {goal} min
            </span>
          </div>
          <ProgressBar
            value={Math.min(1, minutes / Math.max(1, goal))}
            label="Daily goal"
            tone={reached ? "success" : "accent"}
            className="mt-5"
          />
        </Card>

        <Card className="p-5">
          <p className="flex items-center gap-2 text-base font-semibold">
            <Flame className={cn("size-5 shrink-0", streak > 0 ? "text-tempo" : "text-subtle")} aria-hidden />
            {streak > 0 ? `${streak}-day streak` : "Train today to start a streak"}
          </p>
          <ol className="mt-3 grid grid-cols-7 gap-1.5">
            {week.map((d) => (
              <li key={d.day} className="text-center text-xs text-muted">
                <span
                  className={cn("mb-1 block h-2 rounded-full", d.sessions > 0 ? "bg-tempo" : "bg-elevated")}
                  role="img"
                  aria-label={`${d.label}: ${d.sessions > 0 ? "trained" : "no training"}`}
                />
                {new Date(`${d.day}T12:00:00`).toLocaleDateString(undefined, { weekday: "narrow" })}
              </li>
            ))}
          </ol>
        </Card>

        <LitLink
          href="/daily-puzzle"
          className="flex items-center gap-3 rounded-xl bg-surface p-5 ring-1 ring-inset ring-line transition-colors hover:bg-elevated"
        >
          <span className="min-w-0 flex-1">
            <span className="heading-caps block text-base">Daily puzzle</span>
            <span className="mt-1 block text-sm text-muted">{puzzle}</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-subtle" aria-hidden />
        </LitLink>
      </div>
    </section>
  );
}

function SkillTile({ id, sessions }: { id: Category; sessions: SessionRecord[] }) {
  const skill = SKILL_BY_ID[id];
  const recent = sessions.filter((s) => s.category === id).slice(-5);
  const average = recent.length ? Math.round(mean(recent.map((s) => s.score))) : null;

  return (
    // Five tiles: two then three on medium widths, so no row is left with a gap.
    <li
      className={cn(
        skill.className,
        "max-sm:last:col-span-2 sm:col-span-2 sm:nth-[-n+2]:col-span-3 xl:col-span-1 xl:nth-[-n+2]:col-span-1",
      )}
    >
      <LitLink
        href={skill.href}
        className="flex h-full flex-col rounded-xl bg-surface p-4 ring-1 ring-inset ring-line transition-colors hover:bg-elevated sm:p-5"
      >
        <span className="flex items-start justify-between gap-2">
          <SkillIcon skill={skill} />
          {average != null && <span className="font-display text-2xl font-bold tabular"><CountUp value={average} /></span>}
        </span>
        <span className="mt-4 block text-base font-semibold">{skill.name}</span>
        <span className="mt-1 hidden text-sm text-muted sm:block">{skill.blurb}</span>
        <span className="mt-auto block pt-4 text-xs text-muted">
          {average == null ? "Not tried yet" : "Recent average"}
        </span>
        {/* The empty track keeps tiles aligned; it only becomes a progress bar once there is a score. */}
        {average == null ? (
          <span className="mt-2 block h-2 rounded-full bg-bg ring-1 ring-inset ring-line" aria-hidden />
        ) : (
          <ProgressBar value={average / 100} label={`${skill.name} recent average`} tone="skill" className="mt-2" />
        )}
      </LitLink>
    </li>
  );
}
