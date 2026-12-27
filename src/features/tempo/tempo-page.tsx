"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/training/page-header";
import { OnboardingCard } from "@/components/training/onboarding";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/controls";
import { useHydrated } from "@/hooks/use-hydrated";
import { useAppStore } from "@/lib/store";
import { GuessTempoSession } from "./guess-session";
import { MaintainTempoSession } from "./maintain-session";

type Exercise = "maintain" | "guess";

export function TempoPage() {
  const hydrated = useHydrated();
  const search = useSearchParams();
  const onboarded = useAppStore((s) => s.onboarded.tempo);
  const setOnboarded = useAppStore((s) => s.setOnboarded);
  const [exercise, setExercise] = useState<Exercise>("maintain");
  const [showIntro, setShowIntro] = useState(false);

  useEffect(() => {
    const q = search.get("exercise");
    if (q === "guess" || q === "maintain") setExercise(q);
  }, [search]);

  useEffect(() => {
    if (hydrated) setShowIntro(!onboarded);
  }, [hydrated, onboarded]);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (showIntro) {
    return (
      <div className="mx-auto max-w-3xl py-6">
        <OnboardingCard
          skill="tempo"
          title="Tempo"
          steps={[
            "Maintain the Tempo: a click counts you in, then goes silent. Keep tapping every beat.",
            "Guess the Tempo: listen to a short groove and say how fast it is.",
            "Harder levels open once you score well twice at the current one.",
            "Tap with the space bar, your mouse, a finger or a MIDI keyboard.",
          ]}
          onContinue={() => {
            setOnboarded("tempo", true);
            setShowIntro(false);
          }}
        />
      </div>
    );
  }

  const header = (
    <PageHeader
      title="Tempo"
      description="Build a pulse you can trust when nobody is keeping time for you."
      action={
        <Segmented
          label="Exercise"
          value={exercise}
          onChange={setExercise}
          options={[
            { value: "maintain", label: "Maintain" },
            { value: "guess", label: "Guess" },
          ]}
        />
      }
    />
  );

  return (
    <div className="skill-tempo">
      {exercise === "maintain" ? (
        <MaintainTempoSession header={header} />
      ) : (
        <GuessTempoSession header={header} />
      )}
    </div>
  );
}
