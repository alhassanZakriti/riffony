"use client";

import { useEffect, useRef } from "react";
import { Play, Star } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { authHref } from "@/lib/auth/callback";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { hrefWithStars, nextSpeed, STAR_SPEEDS, starsOf } from "./stars";

export function Stars({ earned, className }: { earned: number; className?: string }) {
  return (
    <span role="img" aria-label={`${earned} of ${STAR_SPEEDS.length} stars`} className={cn("flex gap-1", className)}>
      {STAR_SPEEDS.map((s, i) => (
        <Star key={s} aria-hidden className={cn("size-[1em]", i < earned ? "fill-tempo text-tempo" : "text-subtle")} />
      ))}
    </span>
  );
}

/** Shown when a song has been played to the end: what that earned, and what to do next. */
export function StarCard({
  song,
  speed,
  onNext,
}: {
  song: { id: string; title: string };
  /** How fast it was just played. */
  speed: number;
  /** Starts the song again at another speed. */
  onNext: (speed: number) => void;
}) {
  const stars = useAppStore((s) => s.songStars);
  const signedIn = useAppStore((s) => s.progressOwnerId !== null);
  const earned = starsOf(stars, song.id);
  const next = nextSpeed(stars, song.id);
  const here = hrefWithStars(stars, song.id);

  // The song is played further down the page, where this would open out of sight.
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    // Newer browsers return a promise here, which an effect must not.
    void card.current?.scrollIntoView({ block: "center" });
  }, []);

  return (
    <section ref={card} aria-labelledby="stars-heading" className="score-in rounded-2xl bg-surface p-5 ring-1 ring-line ring-inset sm:p-6">
      <div role="status">
        <Stars earned={earned} className="text-3xl" />
        <h2 id="stars-heading" className="mt-3 font-display text-xl font-bold">
          {next ? `You played ${song.title} to the end` : `You have all 3 stars for ${song.title}`}
        </h2>
        <p className="mt-1.5 text-base text-muted">
          {next
            ? next > speed
              ? `Ready to go faster? Play it at ${next * 100}% speed for your next star.`
              : `Now slow it down. At ${next * 100}% you can make every chord change clean, and earn your next star.`
            : "You played it slow, medium and at full speed. Time for another song."}
        </p>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {!signedIn && (
          <ButtonLink href={authHref("/register", here)} variant="primary" size="lg" className="max-sm:w-full">
            Save my stars
          </ButtonLink>
        )}
        {next ? (
          <Button size="lg" variant={signedIn ? "primary" : "secondary"} className="max-sm:w-full" onClick={() => onNext(next)}>
            <Play />
            Play at {next * 100}%
          </Button>
        ) : (
          <ButtonLink href="/songs" size="lg" variant={signedIn ? "primary" : "secondary"} className="max-sm:w-full">
            Pick another song
          </ButtonLink>
        )}
      </div>
      {!signedIn && (
        <p className="mt-4 text-sm text-muted">
          A free account keeps your stars and brings you back to this song. Already have one?{" "}
          <TextLink href={authHref("/login", here)}>Sign in</TextLink>
        </p>
      )}
    </section>
  );
}
