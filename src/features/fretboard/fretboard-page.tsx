"use client";

import { useEffect, useState } from "react";
import { OnboardingCard } from "@/components/training/onboarding";
import { Skeleton } from "@/components/ui/controls";
import { useHydrated } from "@/hooks/use-hydrated";
import { useAppStore } from "@/lib/store";
import { FretboardSession } from "./fretboard-session";

export function FretboardLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-64" />
    </div>
  );
}

export function FretboardPage() {
  const hydrated = useHydrated();
  const onboarded = useAppStore((s) => s.onboarded.fretboard);
  const setOnboarded = useAppStore((s) => s.setOnboarded);
  const [showIntro, setShowIntro] = useState(false);

  useEffect(() => {
    if (hydrated) setShowIntro(!onboarded);
  }, [hydrated, onboarded]);

  if (!hydrated) return <FretboardLoading />;

  if (showIntro) {
    return (
      <div className="mx-auto max-w-3xl py-6">
        <OnboardingCard
          skill="fretboard"
          title="Fretboard"
          steps={[
            "Each question asks you to name a note or find it on the neck. You answer first, then see it.",
            "Positions you miss come back more often.",
            "The next stage opens when you know the current one, however many sessions that takes.",
            "Octave shapes help you get around, but aim to know each note by name.",
          ]}
          onContinue={() => {
            setOnboarded("fretboard", true);
            setShowIntro(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className="skill-fretboard">
      <FretboardSession />
    </div>
  );
}
