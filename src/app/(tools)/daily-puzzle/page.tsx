import { Suspense } from "react";
import { PuzzlePlayer } from "@/features/daily-puzzle/puzzle-player";
import { dailyPuzzleGuide } from "@/features/skill-pages/content/daily-puzzle";
import { Guide } from "@/features/skill-pages/guide";
import { SignedOutOnly } from "@/features/skill-pages/signed-out-only";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/daily-puzzle");

export default function DailyPuzzlePage() {
  return (
    <>
      <Suspense fallback={<div className="mx-auto h-64 max-w-3xl animate-pulse rounded-2xl bg-elevated/40" />}>
        <PuzzlePlayer />
      </Suspense>
      <SignedOutOnly>
        <div className="mt-14 sm:mt-20">
          <Guide guide={dailyPuzzleGuide} />
        </div>
      </SignedOutOnly>
    </>
  );
}
