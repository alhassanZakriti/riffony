import { Suspense } from "react";
import Link from "next/link";
import { Music } from "lucide-react";
import { LitLink } from "@/components/motion/lit-link";
import { RiseWords } from "@/components/motion/rise-words";
import { Strings } from "@/components/motion/strings";
import { ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { DailyPuzzleTeaser } from "@/features/daily-puzzle/daily-puzzle-teaser";
import { timingGuide } from "@/features/skill-pages/content/timing";
import { GuideText, TrainNext } from "@/features/skill-pages/guide";
import { VIDEO_SONGS_LISTED } from "@/features/songs/catalog";
import { SKILLS_META } from "@/lib/product/skills";
import { cn } from "@/lib/utils";
import { PricingSection } from "./pricing-section";
import { SkillPreview } from "./skill-previews";
import { TapTest } from "./tap-test";

const HOW = [
  {
    title: "You answer first",
    blurb: "Every exercise hides the answer until you commit, so you learn to recall it, not recognize it.",
  },
  {
    title: "You see how close you were",
    blurb: "Timing in milliseconds, pitch in cents, reactions in fractions of a second. You always know what to fix.",
  },
  {
    title: "It gets harder when you do well",
    blurb: "Levels open on your scores, not on hours spent. The home screen picks what to work on next.",
  },
] as const;

const wrap = "mx-auto max-w-6xl px-4 sm:px-6";
const section = `${wrap} scroll-mt-24 pb-20 sm:pb-28`;
const heading = "heading-caps text-3xl sm:text-4xl";

export function LandingPage() {
  return (
    <>
      <TapTest join intro="Riffony gives guitar players short exercises with scores. A free account saves your progress on any device. For a quick try, take the rhythm timing test.">
        <h1 className="font-display text-4xl leading-[1.02] font-semibold sm:text-5xl xl:text-6xl">
          <RiseWords>Can you keep time when the click stops?</RiseWords>
        </h1>
      </TapTest>

      <Strings className="mt-10 text-brand sm:mt-14" />

      <section id="songs" className={`${section} pt-12 sm:pt-16`}>
        <h2 className={heading}>Play a song</h2>
        <p className="mt-3 text-lg text-muted">
          See each chord and every strum, with drums and bass behind you. Slow it down to half speed while you learn.
        </p>
        <ul className="reveal mt-8 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {VIDEO_SONGS_LISTED.slice(0, 6).map((song, i) => (
            <li key={song.id} className={cn(i > 3 && "max-sm:hidden")}>
              <Link
                href={`/songs?song=${encodeURIComponent(song.id)}`}
                className="flex h-full items-center gap-3 rounded-xl bg-surface p-3 ring-1 ring-line transition-colors ring-inset hover:bg-elevated"
              >
                <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent/16 text-accent">
                  <Music className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-base font-semibold">{song.title}</span>
                  <span className="block truncate text-sm text-muted">{song.artist}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <ButtonLink href="/songs" variant="primary" size="lg" className="mt-4 max-sm:w-full">
          See all songs
        </ButtonLink>
      </section>

      <section id="features" className={section}>
        <h2 className={heading}>Five skills</h2>
        <p className="mt-3 text-lg text-muted">Pick one and train it for a few minutes a day.</p>
        {/* Phones scroll sideways, with the next tile cut off at the edge. */}
        <ul className="reveal -mx-4 mt-8 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-6 lg:gap-4 lg:overflow-visible lg:p-0">
          {SKILLS_META.map((s, i) => (
            <li
              key={s.id}
              className={cn(
                s.className,
                "w-[78%] max-w-80 shrink-0 snap-start lg:w-auto lg:max-w-none",
                i < 2 ? "lg:col-span-3" : "lg:col-span-2",
              )}
            >
              <LitLink
                href={s.href}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface hover:border-skill"
              >
                <div
                  className="flex h-48 items-center justify-center p-5 lg:h-60"
                  style={{
                    background:
                      "radial-gradient(110% 100% at 50% 0%, color-mix(in oklab, var(--skill) 30%, transparent), transparent 75%)",
                  }}
                >
                  <SkillPreview id={s.id} />
                </div>
                <div className="p-5 pt-3 sm:p-6 sm:pt-3">
                  <h3 className="heading-caps text-xl">{s.name}</h3>
                  <p className="mt-1.5 text-base text-muted">{s.blurb}</p>
                </div>
              </LitLink>
            </li>
          ))}
        </ul>
      </section>

      <section id="neck-run" className={section}>
        <div className="reveal grid overflow-hidden rounded-2xl border border-line bg-surface lg:grid-cols-[1.3fr_1fr] lg:items-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small, already optimised still */}
          <img
            src="/models/neck-run/poster.webp"
            alt="A violet guitar pick flying along six strings toward a row of glowing notes"
            width={1280}
            height={560}
            loading="lazy"
            className="aspect-[16/9] size-full object-cover"
          />
          <div className="p-5 sm:p-10">
            <h2 className={heading}>Neck Run</h2>
            <p className="mt-4 text-lg text-muted">
              Fly down a guitar neck in 3D. A note is called, and you steer onto the string that has it before the gate
              arrives.
            </p>
            <ButtonLink href="/neck-run" variant="primary" size="lg" className="mt-6">
              Play Neck Run
            </ButtonLink>
          </div>
        </div>
      </section>

      <section id="daily-puzzle" className={section}>
        <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
          <DailyPuzzleTeaser />
        </Suspense>
      </section>

      <section id="how-it-works" className={section}>
        <h2 className={heading}>How it works</h2>
        <div className="mt-8 grid gap-3 md:grid-cols-3 lg:gap-4">
          {HOW.map((s) => (
            <div key={s.title} className="reveal rounded-2xl border border-line bg-surface p-6">
              <h3 className="text-xl font-semibold text-balance">{s.title}</h3>
              <p className="mt-2 text-base text-muted">{s.blurb}</p>
            </div>
          ))}
        </div>
      </section>

      <PricingSection />

      <div className={section}>
        <div className="mx-auto max-w-3xl">
          <GuideText sections={timingGuide.sections} questions={timingGuide.questions} />
          <TrainNext pages={timingGuide.related} />
        </div>
      </div>
    </>
  );
}
