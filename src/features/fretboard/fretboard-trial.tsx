"use client";

import type { ReactNode } from "react";
import { CountUp } from "@/components/motion/count-up";
import { OnboardingCard } from "@/components/training/onboarding";
import { SkillLight } from "@/components/training/skill-visual";
import { ButtonLink } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { authHref } from "@/lib/auth/callback";
import { useAppStore } from "@/lib/store";
import { countStep } from "@/lib/visits/track";
import type { SessionRecord } from "@/types";
import { FretboardSession } from "./fretboard-session";

const QUESTIONS = 5;
const HERE = "/fretboard";

function TrialIntro({ onStart }: { onStart: () => void }) {
  const setOnboarded = useAppStore((s) => s.setOnboarded);
  return (
    <Padded>
      <OnboardingCard
        skill="fretboard"
        as="h2"
        className="max-w-3xl"
        title="Five quick questions"
        steps={[
          "All on the low E string, natural notes only. No account needed.",
          "A dot shows a place on the neck. You name the note, then see the answer.",
        ]}
        actionLabel={`Start ${QUESTIONS} questions`}
        onContinue={() => {
          setOnboarded("fretboard", true);
          countStep("try_started", "fretboard");
          onStart();
        }}
      />
    </Padded>
  );
}

const TRIAL = {
  questions: QUESTIONS,
  Intro: TrialIntro,
  onFinish: () => countStep("try_finished", "fretboard"),
};

const answered = (s: SessionRecord) => s.correct + s.errors;

/** Five questions for people without an account. What they answer moves to the account they create. */
export function FretboardTrial() {
  // Drawn on the server too, so there is something to read before the browser's saved progress loads.
  const last = useAppStore((s) => s.sessions.findLast((r) => r.exercise === "fretboard" && answered(r) >= QUESTIONS));

  return (
    <div className="skill-fretboard">
      {last ? (
        <Padded>
          <TrialResults record={last} />
        </Padded>
      ) : (
        <FretboardSession trial={TRIAL} />
      )}
    </div>
  );
}

const Padded = ({ children }: { children: ReactNode }) => (
  <div className="px-4 sm:px-6">{children}</div>
);

function TrialResults({ record }: { record: SessionRecord }) {
  return (
    <section className="relative mx-auto max-w-3xl overflow-hidden rounded-2xl bg-surface p-6 ring-1 ring-inset ring-line sm:p-8">
      <SkillLight />
      <div className="relative">
        <h2 className="text-lg font-semibold">Your Fretboard score</h2>
        <p className="mt-4 flex items-baseline gap-3">
          <span className="score-in font-display text-6xl font-bold text-skill tabular">
            <CountUp value={record.score} />
          </span>
          <span className="text-lg text-muted">out of 100</span>
        </p>
        <p className="mt-2 text-lg text-muted" role="status">
          You got {record.correct} of {answered(record)} right. Speed counts too.
        </p>
        <ButtonLink
          href={authHref("/register", HERE)}
          variant="primary"
          size="lg"
          className="mt-6 h-auto min-h-12 py-2.5 text-center whitespace-normal max-sm:w-full"
        >
          Create a free account to keep going
        </ButtonLink>
        <p className="mt-4 text-sm text-muted">
          Your score comes with you. Already have an account?{" "}
          <TextLink href={authHref("/login", HERE)}>Sign in</TextLink>
        </p>
      </div>
    </section>
  );
}
