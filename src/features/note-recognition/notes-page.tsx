"use client";

import { useEffect, useState } from "react";
import { OnboardingCard } from "@/components/training/onboarding";
import { Skeleton } from "@/components/ui/controls";
import { useHydrated } from "@/hooks/use-hydrated";
import { useAppStore } from "@/lib/store";
import { NoteSession } from "./note-session";

export function NotesPage() {
  const hydrated = useHydrated();
  const onboarded = useAppStore((s) => s.onboarded.notes);
  const setOnboarded = useAppStore((s) => s.setOnboarded);
  const [showIntro, setShowIntro] = useState(false);

  useEffect(() => {
    if (hydrated) setShowIntro(!onboarded);
  }, [hydrated, onboarded]);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (showIntro) {
    return (
      <div className="mx-auto max-w-3xl py-6">
        <OnboardingCard
          skill="notes"
          title="Notes"
          steps={[
            "You see or hear a note. Play the same pitch on your instrument.",
            "The microphone is only used to detect pitch. Your audio never leaves this device.",
            "First you’ll set the mic level in a quiet moment, so soft notes count and room noise doesn’t.",
            "You start with natural notes in one octave. Harder levels add sharps and flats, more range and ear-only notes.",
          ]}
          onContinue={() => {
            setOnboarded("notes", true);
            setShowIntro(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className="skill-notes">
      <NoteSession />
    </div>
  );
}
